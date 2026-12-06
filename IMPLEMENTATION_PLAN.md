# VIRTUAL IPL — Implementation Plan

## Overview
VIRTUAL IPL is a private multiplayer cricket tournament and franchise management platform for ten friends. Each participant owns one IPL franchise, manages their squad, configures their Playing XI and tactical plan, and competes in a full 74-match season (70 league matches + 4 playoffs) driven by an authoritative server-side ball-by-ball simulation engine controlled manually by the Match Host.

## Core Principles
1. **Owners Control Franchises**: Squad selection, Playing XI locking, batting/bowling/fielding tactics.
2. **Host Controls Match Progression**: Start Match, Next Event (1 delivery at a time), Pause, Resume, Innings Break, End Match. Host cannot select delivery outcomes.
3. **Simulation Engine Controls Cricket**: Deterministic seeded PRNG + contextual T20 cricket rules on the server.
4. **Database & Server Authority**: Delivery ledger is the immutable source of truth; state survives refreshes and syncs in real time to all connected clients.

## Milestones

### Phase 0 — Foundation & Design System
- Initialize Next.js App Router (TypeScript strict, Tailwind CSS, ESLint).
- Install dependencies: `framer-motion` / `motion`, `gsap`, `lenis`, `three`, `@react-three/fiber`, `@react-three/drei`, `lucide-react`, `recharts`, `zustand`, `@tanstack/react-query`, `zod`, `@supabase/supabase-js`, `@supabase/ssr`, `clsx`, `tailwind-merge`.
- Dev/Test dependencies: `vitest`, `@vitejs/plugin-react`, `@playwright/test`.
- Establish the midnight-navy & championship-gold sports broadcast design tokens (`#050B19`, `#09152B`, `#101E38`, `#162746`, `#2563EB`, `#3B82F6`, `#F5C451`).
- Generate/create bespoke stadium lighting visuals, original VIRTUAL IPL wordmark, 3D championship trophy scene, and 10 original franchise SVG crests.

### Phase 1 — Database, Auth & Roles
- Complete Supabase PostgreSQL migrations (`0001_initial_schema.sql`, `0002_rls_policies.sql`, `0003_functions_and_indexes.sql`, `seed.sql`) covering all 25 required tables.
- Implement server-side repository abstraction supporting both Supabase PostgreSQL/Auth/Realtime (when configured) and a persistent local SQLite (`node:sqlite`) + HMAC session cookie + SSE realtime pubsub backend so the entire platform runs out-of-the-box locally without fake data or client-side simulation.
- Implement authentication (`/login`, `/register`, `/recover`, `/invite/[token]`) with role enforcement (`ADMIN`, `FRANCHISE_OWNER`, `MATCH_HOST`, `SPECTATOR`).

### Phase 2 — Franchise, Squad, Playing XI & Tactics
- Seed 10 authentic-structure IPL franchises with original crests, home venues, and balanced 18–20 player squads (180+ players total) with realistic simulation attributes, verified/estimated separation, and CSV import support.
- Build `/team`, `/team/playing-xi`, and `/team/tactics`:
  - Strict validation: exactly 11 players, max 4 overseas, 1 captain, 1 wicketkeeper, ordered 1–11 batting lineup, draft & locked submission states.
  - Tactical preferences: Powerplay/Middle/Death batting approach, risk tolerance, matchups, new-ball/spin/death bowling priorities, fielding stance.

### Phase 3 — Cricket Simulation Engine
- Modular TypeScript engine under `src/engine/`:
  - `core/` (seeded PRNG, delivery resolver, match state reducer)
  - `batting/` (batter intent, matchups, phase multipliers)
  - `bowling/` (bowler selection, phase spell limits, economy/wicket modifiers)
  - `fielding/` (catching, run-out, boundary save probabilities)
  - `pitch/` & `weather/` (venue pitch pace/spin/bounce, dew factor)
  - `match-state/` (over progression, strike rotation, wide/no-ball extras, free hit, innings completion, target chase, Super Over / tie handling)
  - `commentary/` (ledger-grounded broadcast commentary generator)
  - `analytics/` (NRR calculator, win probability, partnership & FOW tracker, tournament awards engine)
- Comprehensive Vitest unit & simulation invariants test suite.

### Phase 4 — Multiplayer Live Match Center & Tournament System
- Build `/fixtures` with mathematically validated 74-match IPL schedule (2 virtual groups of 5, 14 matches per team = 70 league + Qualifier 1, Eliminator, Qualifier 2, Final), friend-agreed scheduling/rescheduling workflow, and host assignment.
- Build `/match/[matchId]` broadcast-grade live center with authoritative SSE / Supabase Realtime updates, optimistic concurrency version checks, idempotent delivery progression, animated ball-by-ball chips, boundary/wicket overlays, live scorecard, partnerships, FOW, commentary, and host-only controls.
- Build `/standings` (official NRR sorting), `/stats` (Recharts visualizations, search/sort/filter, player profiles), `/awards` (Orange Cap, Purple Cap, MVP, etc.), and `/admin` (tournament config, invitations, CSV player import, host assignment, audit logs, match corrections).

### Phase 5 — QA, Testing & Verification
- TypeScript `tsc --noEmit`, ESLint, Vitest unit & integration tests, and Playwright E2E multi-role tests (owner XI lock, host ball-by-ball progression, multi-tab real-time sync, standings & stats updates, responsiveness).
