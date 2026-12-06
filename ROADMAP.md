# VIRTUAL IPL — Product & Engineering Roadmap

## Phase 0: Core Platform & Visual Identity (Immediate)
- [x] Architecture & planning documents
- [ ] Next.js 15/16 App Router workspace with TypeScript strict mode & Tailwind CSS
- [ ] Broadcast dark-navy & gold design tokens, typography (`Inter` + `Barlow Condensed` + `JetBrains Mono`)
- [ ] Original VIRTUAL IPL wordmark, 10 original franchise SVG crests, stadium floodlight & 3D trophy visuals
- [ ] Cinematic opening reveal sequence (skippable, `prefers-reduced-motion` compliant)

## Phase 1: Database, Auth & Franchise Roster
- [ ] Complete 25-table PostgreSQL schema & RLS migrations in `supabase/migrations/`
- [ ] Local SQLite mirror + Repository interface + Seed dataset (10 franchises, 180 players, 10 venues, 10 owners, Admin, Host)
- [ ] Authentication pages (`/login`, `/register`, `/recover`, `/invite/[token]`) & session middleware

## Phase 2: Franchise Operations
- [ ] `/team` franchise hub with team balance, batting/bowling/spin/pace ratings
- [ ] `/team/playing-xi` interactive 11-player selector (max 4 OS, C, WK, batting order, lock validation)
- [ ] `/team/tactics` phase-by-phase batting, bowling, and fielding strategy planner

## Phase 3: Authoritative Cricket Engine
- [ ] Seeded deterministic PRNG (`Mulberry32` + SHA-256 seed derivation per match/delivery)
- [ ] Full T20 rules: powerplay/middle/death phases, wides, no-balls, free hits, byes, leg-byes, catches, bowled, LBW, run-outs, stumpings, bowler 4-over cap, DLS/target chase, tie/Super Over
- [ ] Contextual broadcast commentary & NRR math

## Phase 4: Multiplayer Live Match Center & Season Suite
- [ ] IPL 10-team 74-match fixture generator (confirmed 2-group format + repeat pairs + playoffs)
- [ ] `/fixtures` scheduling & host assignment workflow
- [ ] `/match/[matchId]` live broadcast scoreboard, ball chips, host controls, real-time sync
- [ ] `/standings`, `/stats` (Recharts), `/awards`, `/admin` (CSV import, invitations, audit logs)

## Phase 5: Verification & Polish
- [ ] Unit tests for cricket engine, fixture generator, NRR, and XI validation
- [ ] Integration tests for RBAC, idempotency, and match persistence
- [ ] Playwright E2E multi-role browser suite & mobile responsiveness audit
