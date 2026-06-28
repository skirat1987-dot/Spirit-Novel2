# Spirit Novel — Product Requirements (PRD)

## Original problem statement
Build a web app for novel readers and writers. Magical academy theme. Spirit Coin currency (purchased with INR, earned by writers, exchangeable to real currency). 5 reader levels (Beginner→Scholar) — higher tier = more coins per ₹. 9 writer levels (Student→Saint) — higher tier = higher revenue share (10%→50%). Saint requires 10M views + 1M likes + 2M followers + 1 month teaching. Guild formation requires 500 SC; guilds host quests and prize pools. Single owner/admin account for everything. Provide registered admin email & password.

## Personas
- **Reader**: Browses library, unlocks chapters with SC, follows novels, joins guilds.
- **Writer**: Drafts novels with AI assist, publishes chapters, earns SC, ascends ranks, cashes out.
- **Mentor (high-tier writer)**: Posts teaching sessions in Community Hall.
- **Owner/Admin (Sdkirar1987@gmail.com)**: Sees stats, approves cashouts, posts editor announcements.

## Core requirements (static)
- INR-only Razorpay payments to buy SC; min ₹75.
- Chapter price: 10 SC. Free first chapter.
- Writer earns share % × chapter price per read.
- Cashout rate: ₹0.50 per SC, min 200 SC.
- Guild creation cost: 500 SC. Owner can fund prize pools & quests.
- AI writing assistant (grammar/plot/continue/summary) + AI novel recommendations via Claude Sonnet 4.5 (Emergent LLM key).
- Admin auto-seeded on backend startup.

## Implemented (2026-06-28 — MVP)
- Backend FastAPI + MongoDB w/ JWT auth, full CRUD for novels/chapters/posts/guilds/orders/cashouts/transactions, Razorpay create-order + verify, AI endpoints, admin stats.
- Seed: 6 sample novels (1 free chapter each), admin user with 1M SC.
- Frontend React: Landing (academy hero + pillars + tier ladder), Auth, Library (search/filter/AI recommend), Novel detail, Reader (font size + sepia/dark toggle, lock screen for unlock), Writer Hall (create novel, add chapter, AI assist), Community Hall (discussions/teaching/editor posts), Guilds (create/join/prize pool/quest), Wallet (purchase via Razorpay + cashout + tx history), Admin (stats + cashout approval + users), Dashboard.
- Theme: Midnight Indigo + Spirit Gold + Emerald; Cormorant Garamond + Outfit fonts; glassmorphism cards.
- Testing: 22/23 backend tests passed. AI assist returns 402 with friendly message when Emergent LLM budget is exhausted.

## Backlog (P0 / P1 / P2)
- **P0**: Add balance to Emergent LLM key (enables AI assist). Production Razorpay webhook + signature verification flow.
- **P1**: Email verification, password reset (Resend), audiobook player, image uploads for novel covers (object storage).
- **P2**: Real-time discussion (websockets), search suggestions, leaderboard for top writers/guilds, referral program, badge system, multi-language.

## Admin account
- Email: `Sdkirar1987@gmail.com`
- Password: `Deepti@1987`
