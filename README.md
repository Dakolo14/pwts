# Party With The Squad — All White · Ilashe

Event site + ticket-code registration + admin dashboard. Next.js (App Router) with a built-in SQLite database (no external services).

## Run

```bash
npm install
npm run dev        # http://localhost:3100
```

On first run the app creates `data/squad.db` and writes **`data/ADMIN-ACCESS.txt`** with:
- the **owner password** (full access)
- a **6-digit PIN for each of the 6 admins**, plus their 10 codes each

Set `OWNER_PASSWORD=...` before the first run to choose your own owner password.
Delete the `data/` folder to start completely fresh (this wipes all registrations).

## How it works

| Who | Where | What |
|---|---|---|
| Guests | `/` | Event landing page |
| Guests | `/register` | Enter code → details → get pass. `?code=SQD-XXXXX` pre-fills. "Find my pass" recovers a lost link. |
| Guests | `/pass/<id>` | Digital pass with QR, countdown, announcements, "Turn on notifications" |
| Admins | `/admin` | Log in with PIN (sees own codes/guests) or owner password (sees everything) |

Admin features: per-admin code lists with WhatsApp/copy share, registration progress, guest list + search + CSV export,
door check-in by Pass ID, announcements (shown on every pass + web push to subscribed phones), add admins, add codes, reset PINs,
delete a registration (frees the code).

## Notes

- Web push needs HTTPS in production (localhost is fine for testing). On iPhone, guests must "Add to Home Screen" first (iOS 16.4+).
- SQLite file storage needs a host with a persistent disk (a VPS, Railway, Render, Fly.io). On Vercel, swap `lib/db.js` for a hosted database such as Turso or Neon.
- Event details (date, price, phones, sessions) live in `lib/event.js`.
