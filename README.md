# Croft

Single-user personal dashboard. Four modules (parcels): Coffee, Wardrobe, Finance, Calendar. Coffee and Wardrobe are built, the other two are planned. OS-map / ledger-book aesthetic, dark mode only, no SaaS UI patterns (pills, badges, status dots).

**Stack:** Next.js (App Router), React, Supabase (Postgres, Auth), Tailwind. Every package and why it's there: [DEPENDENCIES.md](DEPENDENCIES.md).

## Design System

Ordnance Survey map meets ledger book.

- **Mode:** Dark mode only.
- **Palette** (tokens in [`app/globals.css`](app/globals.css)):
  - Charcoal: background
  - Straw gold: hover, focus, active
  - Copper: values, emphasis, errors
- **Typography:**
  - Titles: Roboto Slab
  - Everything else: JetBrains Mono
- **Geometry:** Square corners, no shadows, hairline dividers.

## Modules

| Parcel   | Status  | Notes                                                                                                                                                      |
| -------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Coffee   | Built   | Tasting journal for brews and café cups, with a taste radar and each bean's average. The dashboard shows a coffee of the day.                              |
| Wardrobe | Built   | Clothes inventory with laundry status. Suggests one outfit a day from what's clean, with ideas from Google's free Gemini tier. Photos are planned.         |
| Finance  | Planned | Multiple accounts, budgets, investment analysis with backtesting. Manual entry is the primary source, no bank sync (Plaid doesn't cover Philippine banks). |
| Calendar | Planned | Several Google accounts in one view, read and write. The dashboard will show a month strip and today's events.                                             |

The dashboard only shows a glance at each parcel and never scrolls. Adding and editing happen on the parcel's own pages.

## Branches

- `main`: production. Protected: pull requests only, CI must pass
- `dev`: integration. Task branches start here and are squash merged back

CI runs the typecheck, lint, format check and tests. A nightly workflow takes an encrypted database backup.

## Conventions

- TypeScript, strict
- `async/await` only
- Named exports only, except where Next.js needs a default
- Custom error classes, no raw `throw new Error()`
- `const`/`let` only
- Prettier-formatted
- Saves are Server Actions. Slow calls to outside services use a route handler, because a browser runs its Server Actions one at a time and the rest would wait (see `app/(app)/wardrobe/ideas/route.ts`)

## Setup

```bash
npm install
npm run dev
```

Env vars in `.env.local`, see `.env.example`.

It needs its own Supabase project with the SQL in `supabase/migrations/` applied in order. Access is pinned to one owner: replace the user id in the policies with your own.
