from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os, logging, uuid, bcrypt, jwt, razorpay, hmac, hashlib, asyncio, secrets, resend
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Literal
from datetime import datetime, timezone, timedelta

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGO = os.environ.get('JWT_ALGO', 'HS256')
ADMIN_EMAIL = os.environ['ADMIN_EMAIL']
ADMIN_PASSWORD = os.environ['ADMIN_PASSWORD']
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

try:
    rz_client = razorpay.Client(auth=(os.environ['RAZORPAY_KEY_ID'], os.environ['RAZORPAY_KEY_SECRET']))
except Exception:
    rz_client = None

RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
TERMS_PDF_URL = os.environ.get('TERMS_PDF_URL', '')
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

app = FastAPI(title="Spirit Novel API")
api = APIRouter(prefix="/api")

# ---------- ECONOMY CONSTANTS ----------
READER_LEVELS = [
    {"level": 1, "name": "Beginner",   "rate_inr_per_100": 75, "bonus_pct": 0,  "min_reads": 0},
    {"level": 2, "name": "Apprentice", "rate_inr_per_100": 71, "bonus_pct": 5,  "min_reads": 25},
    {"level": 3, "name": "Adept",      "rate_inr_per_100": 67, "bonus_pct": 12, "min_reads": 100},
    {"level": 4, "name": "Sage",       "rate_inr_per_100": 63, "bonus_pct": 19, "min_reads": 300},
    {"level": 5, "name": "Scholar",    "rate_inr_per_100": 60, "bonus_pct": 25, "min_reads": 750},
]
WRITER_LEVELS = [
    {"level": 1, "name": "Student",      "share_pct": 10, "min_views": 0,         "min_likes": 0,        "min_followers": 0},
    {"level": 2, "name": "Novice",       "share_pct": 15, "min_views": 50_000,    "min_likes": 500,      "min_followers": 100},
    {"level": 3, "name": "Apprentice",   "share_pct": 20, "min_views": 250_000,   "min_likes": 5_000,    "min_followers": 1_000},
    {"level": 4, "name": "Journeyman",   "share_pct": 25, "min_views": 1_000_000, "min_likes": 25_000,   "min_followers": 10_000},
    {"level": 5, "name": "Expert",       "share_pct": 30, "min_views": 2_500_000, "min_likes": 100_000,  "min_followers": 50_000},
    {"level": 6, "name": "Master",       "share_pct": 35, "min_views": 5_000_000, "min_likes": 300_000,  "min_followers": 250_000},
    {"level": 7, "name": "Grandmaster",  "share_pct": 40, "min_views": 7_000_000, "min_likes": 600_000,  "min_followers": 750_000},
    {"level": 8, "name": "Ancestral",    "share_pct": 45, "min_views": 9_000_000, "min_likes": 850_000,  "min_followers": 1_500_000},
    {"level": 9, "name": "Saint",        "share_pct": 50, "min_views": 10_000_000,"min_likes": 1_000_000,"min_followers": 2_000_000, "requires_teaching": True},
]
CHAPTER_PRICE_SC = 10
GUILD_COST_SC = 500
CASHOUT_RATE_INR_PER_SC = 0.50  # writer cashout rate

# ---------- HELPERS ----------
def now_iso(): return datetime.now(timezone.utc).isoformat()

def hash_pw(p: str) -> str: return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()
def check_pw(p: str, h: str) -> bool:
    try: return bcrypt.checkpw(p.encode(), h.encode())
    except Exception: return False

def make_token(uid: str, role: str) -> str:
    payload = {"sub": uid, "role": role, "exp": datetime.now(timezone.utc) + timedelta(days=30)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)

async def get_current_user(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Missing token")
    try:
        payload = jwt.decode(authorization.split(" ",1)[1], JWT_SECRET, algorithms=[JWT_ALGO])
    except Exception:
        raise HTTPException(401, "Invalid token")
    u = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password": 0})
    if not u: raise HTTPException(401, "User not found")
    return u

async def require_admin(user = Depends(get_current_user)):
    if user.get("role") != "admin": raise HTTPException(403, "Admin only")
    return user

def writer_level_for(views: int, likes: int, followers: int, has_teaching: bool=False) -> int:
    lvl = 1
    for w in WRITER_LEVELS:
        if views >= w["min_views"] and likes >= w["min_likes"] and followers >= w["min_followers"]:
            if w.get("requires_teaching") and not has_teaching: continue
            lvl = w["level"]
    return lvl

def reader_level_for(reads: int) -> int:
    lvl = 1
    for r in READER_LEVELS:
        if reads >= r["min_reads"]: lvl = r["level"]
    return lvl

# ---------- MODELS ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str
    display_name: str

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class NovelIn(BaseModel):
    title: str
    synopsis: str
    genre: str
    cover_url: Optional[str] = None

class ChapterIn(BaseModel):
    title: str
    content: str

class PostIn(BaseModel):
    title: str
    body: str
    type: Literal["discussion", "editor_post", "teaching"] = "discussion"

class GuildIn(BaseModel):
    name: str
    description: str

class PrizePoolIn(BaseModel):
    amount: int
    title: str

class OrderIn(BaseModel):
    amount_inr: int  # rupees

class VerifyPayIn(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    coins: int

class CashoutIn(BaseModel):
    sc_amount: int
    upi_or_account: str

class AIAssistIn(BaseModel):
    text: str
    mode: Literal["grammar", "plot", "continue", "summary"] = "grammar"

class SendOtpIn(BaseModel):
    email: EmailStr
    purpose: Literal["register", "writer_kyc"] = "register"

class VerifyOtpIn(BaseModel):
    email: EmailStr
    code: str
    purpose: Literal["register", "writer_kyc"] = "register"

class WriterApplyIn(BaseModel):
    legal_name: str
    mobile_no: str
    id_type: Literal["aadhaar", "pan", "voter"]
    id_number: str
    id_photo_b64: str           # data URL or raw base64 of ID document
    selfie_b64: Optional[str] = None
    terms_accepted: bool

# ---------- AUTH ----------
@api.post("/auth/register")
async def register(data: RegisterIn):
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing: raise HTTPException(400, "Email already registered")
    # Require verified email OTP and T&C acceptance
    otp_row = await db.otps.find_one({"email": data.email.lower(), "purpose": "register", "verified": True})
    if not otp_row:
        raise HTTPException(400, "Email not verified. Please complete OTP verification first.")
    uid = str(uuid.uuid4())
    is_admin = data.email.lower() == ADMIN_EMAIL.lower()
    user = {
        "id": uid, "email": data.email.lower(), "password": hash_pw(data.password),
        "display_name": data.display_name,
        "role": "admin" if is_admin else "reader",
        "reader_level": 1, "writer_level": 0,
        "spirit_coins": 200 if not is_admin else 100000,
        "stats": {"views": 0, "likes": 0, "followers": 0, "reads": 0, "teaching_sessions": 0},
        "is_writer": False, "email_verified": True,
        "terms_accepted_at": now_iso(),
        "created_at": now_iso(),
    }
    await db.users.insert_one(user)
    await db.otps.delete_many({"email": data.email.lower(), "purpose": "register"})
    user.pop("password", None); user.pop("_id", None)
    return {"token": make_token(uid, user["role"]), "user": user}

@api.post("/auth/login")
async def login(data: LoginIn):
    u = await db.users.find_one({"email": data.email.lower()})
    if not u or not check_pw(data.password, u["password"]):
        raise HTTPException(401, "Invalid credentials")
    u.pop("password", None); u.pop("_id", None)
    return {"token": make_token(u["id"], u["role"]), "user": u}

@api.get("/auth/me")
async def me(user = Depends(get_current_user)):
    return user

@api.post("/auth/become-writer")
async def become_writer(user = Depends(get_current_user)):
    await db.users.update_one({"id": user["id"]}, {"$set": {"is_writer": True, "writer_level": 1}})
    return {"ok": True}

# ---------- OTP (Email) ----------
def _otp_html(code: str):
    return f"""<div style="font-family:Arial,sans-serif;background:#070A13;color:#F3F4F6;padding:40px;border-radius:12px;max-width:480px;margin:auto">
    <h1 style="font-family:'Georgia',serif;color:#D4AF37;letter-spacing:-0.5px;margin:0 0 16px">Spirit Novel Academy</h1>
    <p style="color:#9CA3AF;margin:0 0 24px">Your one-time verification cipher:</p>
    <div style="background:#1A1F2D;border:1px solid #D4AF37;border-radius:12px;padding:24px;text-align:center;font-size:42px;letter-spacing:14px;color:#D4AF37;font-weight:700">{code}</div>
    <p style="color:#6B7280;margin:24px 0 0;font-size:12px">This code expires in 10 minutes. Never share it with anyone.</p>
    </div>"""

@api.post("/auth/send-otp")
async def send_otp(data: SendOtpIn):
    email = data.email.lower()
    code = f"{secrets.randbelow(1_000_000):06d}"
    rec = {"email": email, "code": code, "purpose": data.purpose,
           "verified": False, "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat(),
           "ts": now_iso()}
    await db.otps.delete_many({"email": email, "purpose": data.purpose})
    await db.otps.insert_one(rec)
    sent = False; debug_code = None
    if RESEND_API_KEY:
        try:
            params = {"from": SENDER_EMAIL, "to": [email],
                      "subject": "Your Spirit Novel verification code",
                      "html": _otp_html(code)}
            await asyncio.to_thread(resend.Emails.send, params)
            sent = True
        except Exception as e:
            logging.warning(f"Resend failed: {e} — falling back to dev OTP")
            debug_code = code
    else:
        debug_code = code
    return {"ok": True, "sent": sent, "dev_code": debug_code, "expires_in_sec": 600}

@api.post("/auth/verify-otp")
async def verify_otp(data: VerifyOtpIn):
    email = data.email.lower()
    row = await db.otps.find_one({"email": email, "purpose": data.purpose, "code": data.code})
    if not row: raise HTTPException(400, "Invalid code")
    if datetime.fromisoformat(row["expires_at"]) < datetime.now(timezone.utc):
        raise HTTPException(400, "Code expired")
    await db.otps.update_one({"_id": row["_id"]}, {"$set": {"verified": True, "verified_at": now_iso()}})
    return {"ok": True, "verified": True}

@api.get("/terms")
async def terms():
    return {"pdf_url": TERMS_PDF_URL}

# ---------- WRITER KYC ----------
@api.post("/writer/apply")
async def writer_apply(data: WriterApplyIn, user = Depends(get_current_user)):
    if not data.terms_accepted: raise HTTPException(400, "You must accept the Terms & Conditions")
    otp_row = await db.otps.find_one({"email": user["email"], "purpose": "writer_kyc", "verified": True})
    if not otp_row: raise HTTPException(400, "Please verify your email OTP for KYC first")
    existing = await db.writer_apps.find_one({"user_id": user["id"], "status": {"$in": ["pending", "approved"]}})
    if existing: raise HTTPException(400, f"Application already {existing['status']}")
    app_doc = {
        "id": str(uuid.uuid4()), "user_id": user["id"], "user_email": user["email"],
        "user_name": user["display_name"], "legal_name": data.legal_name,
        "mobile_no": data.mobile_no, "id_type": data.id_type, "id_number": data.id_number,
        "id_photo_b64": data.id_photo_b64, "selfie_b64": data.selfie_b64,
        "terms_accepted_at": now_iso(), "status": "pending",
        "submitted_at": now_iso(),
    }
    await db.writer_apps.insert_one(app_doc)
    await db.otps.delete_many({"email": user["email"], "purpose": "writer_kyc"})
    return {"ok": True, "application_id": app_doc["id"], "status": "pending"}

@api.get("/writer/my-application")
async def my_application(user = Depends(get_current_user)):
    app = await db.writer_apps.find_one({"user_id": user["id"]}, {"_id": 0, "id_photo_b64": 0, "selfie_b64": 0}, sort=[("submitted_at", -1)])
    return app or {"status": "none"}

@api.get("/admin/writer-applications")
async def admin_writer_apps(status: Optional[str] = None, user = Depends(require_admin)):
    flt = {"status": status} if status else {}
    return await db.writer_apps.find(flt, {"_id": 0}).sort("submitted_at", -1).to_list(500)

@api.post("/admin/writer-applications/{aid}/approve")
async def approve_writer(aid: str, user = Depends(require_admin)):
    app = await db.writer_apps.find_one({"id": aid})
    if not app: raise HTTPException(404)
    await db.writer_apps.update_one({"id": aid}, {"$set": {"status": "approved", "reviewed_at": now_iso(), "reviewer_id": user["id"]}})
    await db.users.update_one({"id": app["user_id"]}, {"$set": {"is_writer": True, "writer_level": 1, "kyc": {
        "legal_name": app["legal_name"], "mobile_no": app["mobile_no"],
        "id_type": app["id_type"], "id_verified": True}}})
    return {"ok": True}

@api.post("/admin/writer-applications/{aid}/reject")
async def reject_writer(aid: str, data: dict, user = Depends(require_admin)):
    await db.writer_apps.update_one({"id": aid}, {"$set": {"status": "rejected",
        "reviewed_at": now_iso(), "reviewer_id": user["id"], "reason": data.get("reason","")}})
    return {"ok": True}

# ---------- LEVELS / ECONOMY META ----------
@api.get("/economy/config")
async def economy_config():
    return {
        "reader_levels": READER_LEVELS, "writer_levels": WRITER_LEVELS,
        "chapter_price_sc": CHAPTER_PRICE_SC, "guild_cost_sc": GUILD_COST_SC,
        "cashout_rate_inr_per_sc": CASHOUT_RATE_INR_PER_SC,
    }

# ---------- NOVELS ----------
@api.get("/novels")
async def list_novels(genre: Optional[str] = None, q: Optional[str] = None):
    flt = {}
    if genre and genre != "All": flt["genre"] = genre
    if q: flt["title"] = {"$regex": q, "$options": "i"}
    novels = await db.novels.find(flt, {"_id": 0}).sort("created_at", -1).to_list(200)
    return novels

@api.post("/novels")
async def create_novel(data: NovelIn, user = Depends(get_current_user)):
    if user["role"] != "admin" and not user.get("is_writer"):
        raise HTTPException(403, "Submit and get your writer application approved before publishing.")
    nid = str(uuid.uuid4())
    novel = {
        "id": nid, "author_id": user["id"], "author_name": user["display_name"],
        "title": data.title, "synopsis": data.synopsis, "genre": data.genre,
        "cover_url": data.cover_url or "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=800&q=70",
        "views": 0, "likes": 0, "followers": 0, "chapter_count": 0,
        "created_at": now_iso(),
    }
    await db.novels.insert_one(novel)
    await db.users.update_one({"id": user["id"]}, {"$set": {"is_writer": True, "writer_level": max(1, user.get("writer_level",0))}})
    novel.pop("_id", None); return novel

@api.get("/novels/{nid}")
async def get_novel(nid: str):
    n = await db.novels.find_one({"id": nid}, {"_id": 0})
    if not n: raise HTTPException(404)
    chapters = await db.chapters.find({"novel_id": nid}, {"_id": 0, "content": 0}).sort("idx", 1).to_list(500)
    n["chapters"] = chapters
    await db.novels.update_one({"id": nid}, {"$inc": {"views": 1}})
    return n

@api.post("/novels/{nid}/chapters")
async def add_chapter(nid: str, data: ChapterIn, user = Depends(get_current_user)):
    n = await db.novels.find_one({"id": nid})
    if not n: raise HTTPException(404)
    if n["author_id"] != user["id"] and user["role"] != "admin": raise HTTPException(403)
    count = await db.chapters.count_documents({"novel_id": nid})
    ch = {"id": str(uuid.uuid4()), "novel_id": nid, "idx": count+1,
          "title": data.title, "content": data.content, "price_sc": CHAPTER_PRICE_SC,
          "created_at": now_iso()}
    await db.chapters.insert_one(ch)
    await db.novels.update_one({"id": nid}, {"$set": {"chapter_count": count+1}})
    ch.pop("_id", None); return ch

@api.post("/novels/{nid}/like")
async def like_novel(nid: str, user = Depends(get_current_user)):
    key = {"user_id": user["id"], "novel_id": nid}
    if await db.likes.find_one(key):
        await db.likes.delete_one(key)
        await db.novels.update_one({"id": nid}, {"$inc": {"likes": -1}})
        return {"liked": False}
    await db.likes.insert_one(key)
    await db.novels.update_one({"id": nid}, {"$inc": {"likes": 1}})
    return {"liked": True}

@api.post("/novels/{nid}/follow")
async def follow_novel(nid: str, user = Depends(get_current_user)):
    key = {"user_id": user["id"], "novel_id": nid}
    if await db.follows.find_one(key):
        await db.follows.delete_one(key)
        await db.novels.update_one({"id": nid}, {"$inc": {"followers": -1}})
        return {"following": False}
    await db.follows.insert_one(key)
    await db.novels.update_one({"id": nid}, {"$inc": {"followers": 1}})
    return {"following": True}

@api.post("/chapters/{cid}/unlock")
async def unlock_chapter(cid: str, user = Depends(get_current_user)):
    ch = await db.chapters.find_one({"id": cid}, {"_id": 0})
    if not ch: raise HTTPException(404)
    existing = await db.unlocks.find_one({"user_id": user["id"], "chapter_id": cid})
    if existing: return ch
    price = ch.get("price_sc", CHAPTER_PRICE_SC)
    u = await db.users.find_one({"id": user["id"]})
    if u["spirit_coins"] < price: raise HTTPException(400, "Not enough Spirit Coins")
    novel = await db.novels.find_one({"id": ch["novel_id"]})
    writer = await db.users.find_one({"id": novel["author_id"]})
    share = next((w["share_pct"] for w in WRITER_LEVELS if w["level"] == max(1,writer.get("writer_level",1))), 10)
    writer_earn = max(1, int(price * share / 100))
    await db.users.update_one({"id": user["id"]}, {"$inc": {"spirit_coins": -price, "stats.reads": 1}})
    await db.users.update_one({"id": writer["id"]}, {"$inc": {"spirit_coins": writer_earn, "stats.views": 1}})
    await db.unlocks.insert_one({"user_id": user["id"], "chapter_id": cid, "ts": now_iso()})
    # transactions
    await db.transactions.insert_one({"id": str(uuid.uuid4()), "user_id": user["id"], "type": "spend", "sc": -price, "ref": cid, "ts": now_iso()})
    await db.transactions.insert_one({"id": str(uuid.uuid4()), "user_id": writer["id"], "type": "earn", "sc": writer_earn, "ref": cid, "ts": now_iso()})
    # recompute reader level
    fresh = await db.users.find_one({"id": user["id"]})
    new_rlvl = reader_level_for(fresh["stats"]["reads"])
    if new_rlvl != fresh.get("reader_level"):
        await db.users.update_one({"id": user["id"]}, {"$set": {"reader_level": new_rlvl}})
    # recompute writer level
    wstats = (await db.users.find_one({"id": writer["id"]}))["stats"]
    nw = writer_level_for(wstats["views"], wstats["likes"], wstats["followers"], wstats.get("teaching_sessions",0) >= 4)
    await db.users.update_one({"id": writer["id"]}, {"$set": {"writer_level": nw}})
    return ch

@api.get("/chapters/{cid}")
async def get_chapter(cid: str, user = Depends(get_current_user)):
    ch = await db.chapters.find_one({"id": cid}, {"_id": 0})
    if not ch: raise HTTPException(404)
    n = await db.novels.find_one({"id": ch["novel_id"]})
    is_author = n and n["author_id"] == user["id"]
    is_admin = user["role"] == "admin"
    is_first = ch["idx"] == 1
    unlocked = await db.unlocks.find_one({"user_id": user["id"], "chapter_id": cid})
    if not (is_author or is_admin or is_first or unlocked):
        return {**ch, "content": None, "locked": True}
    return {**ch, "locked": False}

# ---------- COMMUNITY ----------
@api.get("/posts")
async def list_posts(type: Optional[str] = None):
    flt = {}
    if type: flt["type"] = type
    posts = await db.posts.find(flt, {"_id": 0}).sort("created_at", -1).to_list(200)
    return posts

@api.post("/posts")
async def create_post(data: PostIn, user = Depends(get_current_user)):
    if data.type == "editor_post" and user["role"] != "admin":
        raise HTTPException(403, "Only editor (admin) can post editor announcements")
    pid = str(uuid.uuid4())
    post = {"id": pid, "author_id": user["id"], "author_name": user["display_name"],
            "title": data.title, "body": data.body, "type": data.type,
            "comments": [], "created_at": now_iso()}
    await db.posts.insert_one(post)
    if data.type == "teaching":
        await db.users.update_one({"id": user["id"]}, {"$inc": {"stats.teaching_sessions": 1}})
    post.pop("_id", None); return post

@api.post("/posts/{pid}/comment")
async def comment_post(pid: str, data: dict, user = Depends(get_current_user)):
    await db.posts.update_one({"id": pid},
        {"$push": {"comments": {"id": str(uuid.uuid4()), "author_id": user["id"],
                                "author_name": user["display_name"], "body": data.get("body",""), "ts": now_iso()}}})
    return {"ok": True}

# ---------- GUILDS ----------
@api.get("/guilds")
async def list_guilds():
    return await db.guilds.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)

@api.post("/guilds")
async def create_guild(data: GuildIn, user = Depends(get_current_user)):
    u = await db.users.find_one({"id": user["id"]})
    if u["spirit_coins"] < GUILD_COST_SC: raise HTTPException(400, f"Need {GUILD_COST_SC} Spirit Coins to form guild")
    await db.users.update_one({"id": user["id"]}, {"$inc": {"spirit_coins": -GUILD_COST_SC}})
    await db.transactions.insert_one({"id": str(uuid.uuid4()), "user_id": user["id"], "type": "guild_create", "sc": -GUILD_COST_SC, "ts": now_iso()})
    gid = str(uuid.uuid4())
    g = {"id": gid, "name": data.name, "description": data.description, "owner_id": user["id"],
         "owner_name": user["display_name"], "members": [user["id"]], "treasury": 0,
         "prize_pools": [], "quests": [], "created_at": now_iso()}
    await db.guilds.insert_one(g); g.pop("_id", None); return g

@api.post("/guilds/{gid}/join")
async def join_guild(gid: str, user = Depends(get_current_user)):
    await db.guilds.update_one({"id": gid}, {"$addToSet": {"members": user["id"]}})
    return {"ok": True}

@api.post("/guilds/{gid}/prize-pool")
async def add_pool(gid: str, data: PrizePoolIn, user = Depends(get_current_user)):
    g = await db.guilds.find_one({"id": gid})
    if not g: raise HTTPException(404)
    if g["owner_id"] != user["id"]: raise HTTPException(403, "Only guild owner")
    u = await db.users.find_one({"id": user["id"]})
    if u["spirit_coins"] < data.amount: raise HTTPException(400, "Insufficient coins")
    await db.users.update_one({"id": user["id"]}, {"$inc": {"spirit_coins": -data.amount}})
    pool = {"id": str(uuid.uuid4()), "title": data.title, "amount": data.amount, "claimed_by": [], "created_at": now_iso()}
    await db.guilds.update_one({"id": gid}, {"$push": {"prize_pools": pool}, "$inc": {"treasury": data.amount}})
    return pool

@api.post("/guilds/{gid}/quest")
async def add_quest(gid: str, data: dict, user = Depends(get_current_user)):
    g = await db.guilds.find_one({"id": gid})
    if not g or g["owner_id"] != user["id"]: raise HTTPException(403)
    quest = {"id": str(uuid.uuid4()), "title": data.get("title"), "reward_sc": int(data.get("reward_sc",10)),
             "description": data.get("description",""), "completed_by": [], "created_at": now_iso()}
    await db.guilds.update_one({"id": gid}, {"$push": {"quests": quest}})
    return quest

# ---------- PAYMENTS (Razorpay) ----------
def coins_for_inr(amount_inr: int, reader_level: int) -> int:
    rl = next((r for r in READER_LEVELS if r["level"] == reader_level), READER_LEVELS[0])
    # base: 100 coins per rate_inr_per_100 rupees
    return int(round((amount_inr / rl["rate_inr_per_100"]) * 100))

@api.post("/payments/create-order")
async def create_order(data: OrderIn, user = Depends(get_current_user)):
    if data.amount_inr < 75: raise HTTPException(400, "Minimum ₹75")
    coins = coins_for_inr(data.amount_inr, user.get("reader_level", 1))
    if not rz_client:
        # mocked order
        order_id = f"order_mock_{uuid.uuid4().hex[:12]}"
        await db.orders.insert_one({"id": order_id, "user_id": user["id"], "amount_inr": data.amount_inr,
                                    "coins": coins, "status": "created", "mock": True, "ts": now_iso()})
        return {"order_id": order_id, "amount": data.amount_inr * 100, "coins": coins, "mock": True,
                "key_id": os.environ.get("RAZORPAY_KEY_ID","")}
    rz_order = rz_client.order.create({"amount": data.amount_inr * 100, "currency": "INR", "payment_capture": 1,
                                       "notes": {"user_id": user["id"], "coins": str(coins)}})
    await db.orders.insert_one({"id": rz_order["id"], "user_id": user["id"], "amount_inr": data.amount_inr,
                                "coins": coins, "status": "created", "ts": now_iso()})
    return {"order_id": rz_order["id"], "amount": rz_order["amount"], "coins": coins, "key_id": os.environ["RAZORPAY_KEY_ID"]}

@api.post("/payments/verify")
async def verify_payment(data: VerifyPayIn, user = Depends(get_current_user)):
    order = await db.orders.find_one({"id": data.razorpay_order_id})
    if not order: raise HTTPException(404, "Order not found")
    if order.get("status") == "paid": return {"ok": True, "already": True}
    valid = False
    if order.get("mock"):
        valid = True
    elif rz_client:
        try:
            rz_client.utility.verify_payment_signature({
                "razorpay_order_id": data.razorpay_order_id,
                "razorpay_payment_id": data.razorpay_payment_id,
                "razorpay_signature": data.razorpay_signature})
            valid = True
        except Exception:
            valid = False
    if not valid: raise HTTPException(400, "Invalid signature")
    coins = order["coins"]
    await db.users.update_one({"id": user["id"]}, {"$inc": {"spirit_coins": coins}})
    await db.orders.update_one({"id": data.razorpay_order_id}, {"$set": {"status": "paid", "payment_id": data.razorpay_payment_id, "paid_at": now_iso()}})
    await db.transactions.insert_one({"id": str(uuid.uuid4()), "user_id": user["id"], "type": "purchase", "sc": coins, "inr": order["amount_inr"], "ts": now_iso()})
    return {"ok": True, "coins": coins}

@api.post("/payments/cashout")
async def cashout(data: CashoutIn, user = Depends(get_current_user)):
    if data.sc_amount < 200: raise HTTPException(400, "Minimum 200 SC")
    u = await db.users.find_one({"id": user["id"]})
    if u["spirit_coins"] < data.sc_amount: raise HTTPException(400, "Insufficient")
    inr = round(data.sc_amount * CASHOUT_RATE_INR_PER_SC, 2)
    await db.users.update_one({"id": user["id"]}, {"$inc": {"spirit_coins": -data.sc_amount}})
    req = {"id": str(uuid.uuid4()), "user_id": user["id"], "sc_amount": data.sc_amount, "inr": inr,
           "account": data.upi_or_account, "status": "pending", "ts": now_iso()}
    await db.cashouts.insert_one(req)
    await db.transactions.insert_one({"id": str(uuid.uuid4()), "user_id": user["id"], "type": "cashout", "sc": -data.sc_amount, "inr": inr, "ts": now_iso()})
    req.pop("_id", None); return req

@api.get("/wallet/transactions")
async def my_tx(user = Depends(get_current_user)):
    return await db.transactions.find({"user_id": user["id"]}, {"_id": 0}).sort("ts", -1).to_list(200)

# ---------- AI ----------
@api.post("/ai/assist")
async def ai_assist(data: AIAssistIn, user = Depends(get_current_user)):
    if not EMERGENT_LLM_KEY: raise HTTPException(503, "AI not configured")
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        prompts = {
            "grammar": "Fix grammar/spelling/style of this novel excerpt. Return only the polished text.",
            "plot": "Suggest 3 compelling plot directions to continue this scene. Be specific and creative.",
            "continue": "Continue this novel excerpt in the same voice and style for ~200 words.",
            "summary": "Summarize this excerpt in 3 bullet points.",
        }
        chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=f"writer-{user['id']}-{uuid.uuid4().hex[:6]}",
                       system_message="You are a master story editor at Spirit Novel Academy. Help authors craft magical web novels.").with_model("anthropic", "claude-sonnet-4-5-20250929")
        msg = UserMessage(text=f"{prompts[data.mode]}\n\n---\n{data.text}")
        out = await chat.send_message(msg)
        return {"result": out}
    except Exception as e:
        logging.exception("AI assist failed")
        msg = str(e)
        if "Budget" in msg or "budget" in msg:
            raise HTTPException(402, "AI budget exhausted — add balance under Profile → Universal Key → Add Balance to enable AI features.")
        raise HTTPException(500, f"AI error: {e}")

@api.get("/ai/recommendations")
async def ai_recommend(user = Depends(get_current_user)):
    novels = await db.novels.find({}, {"_id":0}).sort("views", -1).to_list(20)
    if not novels: return {"recommendations": []}
    if not EMERGENT_LLM_KEY:
        return {"recommendations": novels[:5]}
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        catalog = "\n".join([f"- {n['title']} ({n['genre']}): {n['synopsis'][:120]}" for n in novels])
        chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=f"rec-{user['id']}",
                       system_message="You are a magical librarian. Recommend novels for the reader.").with_model("anthropic", "claude-sonnet-4-5-20250929")
        prompt = f"Reader '{user['display_name']}' (level {user.get('reader_level',1)}). Pick 3 best novels from this catalog and explain in 1 line each:\n{catalog}"
        out = await chat.send_message(UserMessage(text=prompt))
        return {"recommendations": novels[:5], "ai_note": out}
    except Exception as e:
        return {"recommendations": novels[:5], "ai_note": f"(AI unavailable: {e})"}

# ---------- ADMIN ----------
@api.get("/admin/stats")
async def admin_stats(user = Depends(require_admin)):
    return {
        "users": await db.users.count_documents({}),
        "writers": await db.users.count_documents({"is_writer": True}),
        "novels": await db.novels.count_documents({}),
        "chapters": await db.chapters.count_documents({}),
        "guilds": await db.guilds.count_documents({}),
        "posts": await db.posts.count_documents({}),
        "orders_paid": await db.orders.count_documents({"status": "paid"}),
        "total_inr": sum([o["amount_inr"] async for o in db.orders.find({"status":"paid"})]),
        "cashouts_pending": await db.cashouts.count_documents({"status": "pending"}),
    }

@api.get("/admin/cashouts")
async def admin_cashouts(user = Depends(require_admin)):
    return await db.cashouts.find({}, {"_id":0}).sort("ts", -1).to_list(500)

@api.post("/admin/cashouts/{cid}/approve")
async def approve_cashout(cid: str, user = Depends(require_admin)):
    await db.cashouts.update_one({"id": cid}, {"$set": {"status": "paid", "paid_at": now_iso()}})
    return {"ok": True}

@api.get("/admin/users")
async def admin_users(user = Depends(require_admin)):
    return await db.users.find({}, {"_id":0, "password":0}).to_list(500)

# ---------- SEED ----------
async def seed():
    existing = await db.users.find_one({"email": ADMIN_EMAIL.lower()})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()), "email": ADMIN_EMAIL.lower(), "password": hash_pw(ADMIN_PASSWORD),
            "display_name": "Academy Master", "role": "admin",
            "reader_level": 5, "writer_level": 9,
            "spirit_coins": 1_000_000, "is_writer": True,
            "stats": {"views": 0, "likes": 0, "followers": 0, "reads": 0, "teaching_sessions": 12},
            "created_at": now_iso(),
        })
        logging.info("Admin seeded")
    # seed some novels if empty
    if await db.novels.count_documents({}) == 0:
        admin = await db.users.find_one({"email": ADMIN_EMAIL.lower()})
        sample = [
            ("Ascension of the Sage", "Fantasy", "A broken spirit core leads an outcast to the highest tower of magic.", "https://images.unsplash.com/photo-1730451309552-44e5690629dd?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NzZ8MHwxfHNlYXJjaHwzfHxmYW50YXN5JTIwYm9vayUyMGNvdmVyfGVufDB8fHx8MTc4MjYxNDM0NHww&ixlib=rb-4.1.0&q=85"),
            ("The Cultivator's Vow", "Cultivation", "A mortal vows to reach immortality through forbidden techniques.", "https://images.pexels.com/photos/1791741/pexels-photo-1791741.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"),
            ("Stellar Mage", "Sci-Fi", "Magic returns in a world ruled by starships and AI.", None),
            ("Letters from the Moon", "Romance", "Two scribes fall in love through enchanted parchment.", None),
            ("The Hollow Library", "Mystery", "Books in the Grand Library are disappearing one by one.", None),
            ("Neon Spell, Tokyo Rain", "Urban", "Modern witches battle for the soul of a city.", None),
        ]
        for title, genre, syn, cover in sample:
            nid = str(uuid.uuid4())
            await db.novels.insert_one({
                "id": nid, "author_id": admin["id"], "author_name": admin["display_name"],
                "title": title, "synopsis": syn, "genre": genre,
                "cover_url": cover or "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=800&q=70",
                "views": 0, "likes": 0, "followers": 0, "chapter_count": 1,
                "created_at": now_iso(),
            })
            await db.chapters.insert_one({
                "id": str(uuid.uuid4()), "novel_id": nid, "idx": 1,
                "title": "Chapter 1: The Awakening",
                "content": "The central spire of the Grand Library hummed with ancient energy. Master Alden whispered to the initiate: 'Each island contains the essence of a different world. To write is to bind them together. To read is to unlock their gates.'\n\nThe halls glittered with motes of gold dust, and somewhere far above, a bell rang once.",
                "price_sc": CHAPTER_PRICE_SC, "created_at": now_iso(),
            })
        logging.info("Seed novels created")

# ---------- BOOT ----------
@app.on_event("startup")
async def startup():
    await seed()

app.include_router(api)
app.add_middleware(CORSMiddleware, allow_credentials=True,
                   allow_origins=os.environ.get('CORS_ORIGINS','*').split(','),
                   allow_methods=["*"], allow_headers=["*"])
logging.basicConfig(level=logging.INFO)

@app.on_event("shutdown")
async def shutdown(): client.close()
