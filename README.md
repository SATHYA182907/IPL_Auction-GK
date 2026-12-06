# VIRTUAL IPL

A multiplayer IPL cricket tournament & franchise management platform built with Next.js App Router, TypeScript, Tailwind CSS, Motion, GSAP, Lenis, React Three Fiber, Recharts, and a server-authoritative ball-by-ball simulation engine.

## Core Philosophy
- **Owners Control Franchises**: Playing XI selection (11 players, max 4 overseas, C, WK, batting order) and phase-by-phase tactics.
- **Host Controls Match Progression**: Start Match, Next Event (one delivery at a time), Pause, Resume, Start 2nd Innings, End Match. Hosts cannot pick outcomes.
- **Simulation Engine Controls Cricket**: Deterministic seeded PRNG + T20 rules running exclusively on the server.

## Quick Start (Local Mode — Zero External Setup)
```bash
pnpm install
pnpm dev
```
Open `http://localhost:3000`. The built-in `node:sqlite` database (`.data/virtual-ipl.db`) and Server-Sent Events (SSE) realtime hub initialize automatically with all 10 franchises, 150 players, 74 IPL fixtures, and demo friend accounts (password `VirtualIPL@2026`):
- `host@virtualipl.gg` (`MATCH_HOST`)
- `admin@virtualipl.gg` (`ADMIN`)
- `csk@virtualipl.gg` .. `lsg@virtualipl.gg` (`FRANCHISE_OWNER`)
- `spectator@virtualipl.gg` (`SPECTATOR`)

## Supabase Mode (Optional Cloud PostgreSQL + Auth + Realtime)
1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
2. Apply migrations in `supabase/migrations/0001_initial_schema.sql`, `0002_rls_policies.sql`, `0003_functions_and_indexes.sql`.

## Verification Commands
- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build`
- `pnpm test:e2e`
