# TripSplit

Collaborative group trip planner with multi-stop routes and smart expense settlement.
Built solo for **GDG IIT Patna × Hack2Skill**.

**Live:** https://tripsplit-nu-ten.vercel.app — tap **✨ Try demo** to load the Rajasthan sample trip from the problem statement.

| Home | Route | Expenses |
|---|---|---|
| ![Home](docs/home.png) | ![Route](docs/route.png) | ![Expenses](docs/exp.png) |
| **Add expense** | **Balances** | **Summary** |
| ![Add expense](docs/sheet.png) | ![Balances](docs/bal.png) | ![Summary](docs/sum.png) |

Design system: [`DESIGN.md`](DESIGN.md) (Poppins, sunflower yellow, pastel icon circles; inspired by a Splitwise redesign concept on Dribbble).

## Features (core)
- **Trips:** name, origin, destination, dates, base currency. Invite by link or 6-letter join code.
- **Roles:** Trip Admin (members, settings, close trip) and Member. Admin can make others admin.
- **Join any time:** join date/time is recorded. **Mark left** from a date → not charged after it.
- **Route:** origin → any number of stops → destination. Add, edit, remove, reorder, and **insert a stop between any two**. Travel mode per leg (car/cab, bus, train, flight, bike, walk). Arrival/departure time, stay duration, notes.
- **Expenses:** title, amount, category, date, payer, split among chosen people. **Equal** or **exact amounts**. Fixed/pre-booked costs (hotel, tickets) can be entered before the trip.
- **Live balances** for everyone, any time.
- **End-of-trip report:** total and per-person spend, category donut, day-by-day chart, paid vs consumed, minimised settlement.
- **Multi-user sync:** every change shows for everyone instantly (Supabase Realtime).

## Extra features (all live)
1. **Real-time sync** (no refresh needed).
2. **Route map** — OpenStreetMap + Leaflet, stops auto-geocoded. Fails silently if offline.
3. **AI travel tips per stop** — Gemini suggests sights, local food and travel time to the next stop. Suggestions only; never touches money. Tries 3 models, shows a friendly message if all are busy.
4. **One-click demo trip** — the exact PDF scenario (incl. Ajmer added mid-route and Neha joining on Day 4).
5. **Pay with UPI** — one-tap `upi://` link to the person you owe (set your UPI ID in People).
6. **Share settlement** to WhatsApp or copy as text.
7. **Activity feed** — who added/edited/removed what.
8. **CSV export** of all expenses with per-person shares.
9. **Guest login** — just type a name. No password, no email.
10. **Conflict-safe editing** — two people editing the same thing never overwrite each other silently.

## How the late-joiner rule works
- Each member has `joined_on` (and optional `left_on`).
- A member is **active on day D** if `joined_on ≤ D` and (`left_on` is empty or `D < left_on`).
- When you add an expense, the split list **defaults to people active on that expense's date**. Change the date and the list updates.
- Inactive people are greyed out. Only the **Admin** can tick them in (explicit inclusion).
- The database function `save_expense` re-checks this, so a member cannot bypass it with a crafted request.

## How settlement works
All money is stored as **integer paise** — no floating point.
1. **Rounding:** equal split = floor share each; the leftover paise go one each to the first people in a fixed order. Shares always add up exactly to the total. The database rejects any split that doesn't.
2. **Net balance** per person = paid − consumed. If you pay and are in the split, your own share cancels out.
3. **Debt simplification:** repeatedly match the person who owes the most with the person owed the most and settle the smaller amount. Circular debts (A→B→C→A) disappear because only net balances are used. Gives at most n−1 payments.

All of this is plain deterministic code in [`src/lib/money.ts`](src/lib/money.ts), tested in [`money.test.ts`](src/lib/money.test.ts) — including the PDF scenario (Karan → Aman ₹2,900, Riya → Aman ₹1,700, Neha → Aman ₹300).

## Edge cases (Section 5)
| Scenario | How |
|---|---|
| Joins mid-trip | Default split excludes them before `joined_on`; DB blocks non-admins |
| Leaves early | Excluded from `left_on` onward |
| Split among some | Only `expense_splits` rows are charged |
| Payer in split | Net = paid − own share |
| Uneven amounts | Largest-remainder paise rounding; DB checks sum |
| Circular debts | Net balances → greedy settle |
| Two editors at once | Every row has a `version`; stale writes are rejected and the latest data reloads |
| Stop inserted between | Fractional `position` (midpoint) — one row changes, order is right for everyone |
| Mode changed | Stored on the leg's destination stop, synced live |

## Tech stack
React 19 + TypeScript + Vite · Tailwind CSS v4 · lucide-react icons · Supabase (Postgres, Row Level Security, anonymous auth, Realtime) · Recharts · Leaflet/OpenStreetMap · Google Gemini API · Vercel (static + 1 serverless function) · Vitest.

Open-source libraries and the Vite React template are used as declared boilerplate.

## Setup
```bash
pnpm install
cp .env.example .env.local   # fill in values
pnpm dev
pnpm test                    # money logic tests
```
Database: run the SQL files in `supabase/migrations/` in order (or `scripts/sql.sh <file>` with a Supabase access token), and enable **Anonymous sign-ins** in Supabase Auth.
`node --env-file=.env.local scripts/smoke.mjs` runs 11 live checks of the database rules.

## Environment variables
| Name | Where | What |
|---|---|---|
| `VITE_SUPABASE_URL` | client | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | client | Supabase publishable (public) key |
| `GEMINI_API_KEY` | server only (`api/suggest.ts`) | Google AI Studio key |

No secrets are committed. See `.env.example`.
