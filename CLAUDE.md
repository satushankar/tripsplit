# TripSplit
Group trip planner + expense splitter. Vite + React + TS, Tailwind v4, Supabase (Postgres, anon auth, RLS, Realtime), Vercel. Hackathon: ship > perfect.

## Commands
- `pnpm dev` · `pnpm test` (vitest) · `pnpm typecheck` · `pnpm build`
- Before saying done: `pnpm typecheck && pnpm test && pnpm build`
- Deploy: `vercel --prod` · DB changes: new file in `supabase/migrations/`, apply via `scripts/sql.sh <file>`

## Rules
- Money = integer paise (`amount_minor`). Never floats. Never LLM math.
- All money logic lives in `src/lib/money.ts`. Change it → add/adjust a test in `money.test.ts` first.
- Expenses are written only through RPC `save_expense` (checks sum = amount + late-joiner rule). Don't insert directly.
- Every row update: `.eq('version', v)` + bump version; 0 rows back = conflict → toast + refetch. Never silent overwrite.
- Stop order = fractional `position` (midpoint on insert/move). Never renumber all stops.
- Travel mode lives on the destination stop (`mode_from_prev`).
- Secrets: `GEMINI_API_KEY` only in `api/` (server). Client gets only `VITE_` public keys. Never commit `.env*` (except `.env.example`).
- Gemini / Nominatim failures must never break a page.
- UI follows `DESIGN.md` exactly. No colour, radius or font outside it. Build from primitives in `src/components/ui.tsx`.
- Mobile first (375px). Every list: loading, empty, error state.
- No new dependency for something < 20 lines.

## Layout
`src/lib` logic + supabase client · `src/pages` routes · `src/components` UI · `supabase/migrations` SQL · `api/` Vercel functions · `scripts/` automation

## Mistakes log (add a line every time Claude gets something wrong)
-
