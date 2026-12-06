# VIRTUAL IPL — System Architecture

## Architectural Layers
```
┌────────────────────────────────────────────────────────────────────┐
│ Presentation Layer (Next.js App Router, RSC + Client Islands)      │
│  • Tailwind Design System  • Motion / GSAP / Lenis / R3F Trophy    │
│  • Zustand (ephemeral UI state) + TanStack Query (server cache)    │
└───────────────────────────────┬────────────────────────────────────┘
                                │ HTTPS / Server Actions / REST API
┌───────────────────────────────▼────────────────────────────────────┐
│ Application & Auth Layer (`src/app/api/*`, `src/lib/auth/*`)       │
│  • Zod Schema Validation   • Role-Based Access Control (RBAC)      │
│  • Optimistic Concurrency (`version` guard) & Idempotency Keys     │
│  • Audit Logging for every privileged mutation                     │
└───────────────────────────────┬────────────────────────────────────┘
                                │
        ┌───────────────────────┴────────────────────────┐
        ▼                                                ▼
┌───────────────────────────┐              ┌─────────────────────────┐
│ Cricket Simulation Engine │              │ Realtime Broadcast Hub  │
│ (`src/engine/*`)          │              │ • Supabase Realtime OR  │
│ • Deterministic Seed PRNG │              │   Server SSE PubSub     │
│ • Delivery Ledger Reducer │              │ • Match state fan-out   │
│ • Pitch/Weather/Tactics   │              └─────────────────────────┘
└────────────┬──────────────┘
             │ Atomic Transactions
┌────────────▼───────────────────────────────────────────────────────┐
│ Persistence Layer (`src/lib/database/*`)                           │
│  • Dual Adapter: Supabase PostgreSQL (RLS) | Local `node:sqlite`   │
│  • Immutable `deliveries` ledger as single source of truth         │
└────────────────────────────────────────────────────────────────────┘
```

## Security & Authority Model
- **Browser is Untrusted**: The client never computes delivery outcomes, never sets match seeds, and never bypasses RBAC.
- **Role Matrix**:
  - `ADMIN`: Tournament config, invitations, franchise assignments, player CRUD/CSV import, fixture config, host assignment, audit logs, match correction authorization.
  - `FRANCHISE_OWNER`: Owns exactly 1 franchise; manages its squad view, Playing XI, and Tactics (blocked from other franchises via server + RLS). Can propose/confirm fixture dates for own matches.
  - `MATCH_HOST`: Assigned to matches; triggers lifecycle transitions (`Start`, `Next Event`, `Pause`, `Resume`, `Innings Break`, `End`) using idempotency keys. Cannot pick outcomes.
  - `SPECTATOR`: Strictly read-only across all live matches, scorecards, standings, stats, and awards.
- **State Reconstruction**: Refreshing `/match/[matchId]` replays or reads the persisted `matches`, `innings`, `deliveries`, `batter_innings`, `bowling_figures`, `partnerships`, and `fall_of_wickets` tables. No delivery is ever regenerated.

## Dual Persistence Mode
- **Supabase Mode**: Activated when `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are configured. Uses `@supabase/ssr` for auth/cookies, PostgreSQL with RLS for data, and Supabase Realtime Postgres Changes/Broadcast for live sync.
- **Local Server Mode**: Activated automatically when Supabase keys are absent. Uses Node's built-in `node:sqlite` database at `.data/virtual-ipl.db`, HMAC-SHA256 signed HTTP-only session cookies, and Node `EventEmitter` + Server-Sent Events (`/api/realtime/matches/[matchId]`) for genuine multi-client live synchronization.
