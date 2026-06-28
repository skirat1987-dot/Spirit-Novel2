# Spirit Novel — Product Requirements (PRD)

## Original problem statement
Build a web app for novel readers and writers. Magical academy theme. Spirit Coin currency (purchased with INR, earned by writers, exchangeable to real currency). 5 reader levels (Beginner→Scholar). 9 writer levels (Student→Saint). Saint requires 10M views + 1M likes + 2M followers + 1 month teaching. Guild formation requires 500 SC; guilds host quests and prize pools. Single owner/admin account. T&C tick-bar + email OTP at signup. Writer onboarding needs ID proof (Aadhaar/PAN/Voter) and Editor approval.

## Implemented (latest — 2026-06-28)
### Iteration 2 additions
- **Terms & Conditions** — PDF link + mandatory checkbox at register and writer KYC (`GET /api/terms` returns the PDF URL).
- **Email OTP verification** (Resend integration with `re_…` key configured). Used at register and writer KYC. Resend test sandbox limitation: only delivers to the Resend account owner's email; the backend gracefully falls back to returning a `dev_code` in the response so flow is never blocked. To enable real delivery to all users, verify a domain at https://resend.com/domains and update `SENDER_EMAIL` in `/app/backend/.env`.
- **Writer KYC application** — `/writer/apply` accepts legal name, mobile no., ID type (aadhaar/pan/voter), ID number, ID photo (base64), optional selfie; requires verified writer_kyc OTP and T&C tick.
- **Editor approval workflow** — Admin sees pending apps with image preview; can Approve (sets `is_writer=true`, `writer_level=1`) or Reject (with reason).
- **Novel publishing gated** — `/api/novels` POST blocks non-writer non-admin users (`403`), forcing the writer-application path.
- **Backend: 20/20 new tests passed. Iteration 1: 22/23 passed.**

### Iteration 1 (MVP)
- FastAPI + Mongo + JWT, full Spirit Coin economy (5 reader + 9 writer tiers), Razorpay test-mode INR purchase + writer cashout, guild creation/prize pools/quests, community discussions/teaching/editor posts, Claude Sonnet 4.5 AI assist + recommendations (gated on Emergent LLM balance).
- React frontend: landing, library, novel detail, reader with font/theme controls, writer hall, community, guilds, wallet, admin, dashboard.

## Admin / Owner credentials
- Email: `Sdkirar1987@gmail.com`
- Password: `Deepti@1987`

## Known limitations / Backlog
- **P0**: (a) Top-up Emergent LLM key → activates AI assist & recommendations. (b) Verify a real domain in Resend → unlocks OTP delivery to all users.
- **P1**: Object Storage migration for KYC images (currently base64 in Mongo — fine for early traffic, ~1–2MB per doc), Razorpay webhook with signature verification, audiobook player, email verification reminders.
- **P2**: SMS OTP via Twilio (deferred per user), referrals, leaderboards, badges, multi-language, real-time discussion via websockets.
