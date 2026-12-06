# API Documentation

All endpoints are server-authoritative Next.js Route Handlers under `src/app/api/`:

- `GET /api/health`: Health & active tournament check.
- `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout`, `GET /api/auth/session`, `POST /api/auth/recover`: Cookie-signed authentication and invite registration.
- `GET /api/tournament`: Tournament overview, 10 franchises, standings, and summary counts.
- `GET /api/franchises/[franchiseId]`: Franchise squad, Playing XI, fixtures, and owner-scoped tactics.
- `GET|PUT /api/team/playing-xi`: Validate (11 players, <=4 overseas, C, WK, >=5 bowlers) and persist/lock Playing XI.
- `GET|PUT /api/team/tactics`: Persist/lock phase batting, bowling, and fielding tactics (owner-only).
- `GET /api/fixtures`, `PATCH /api/fixtures/[fixtureId]/schedule`: Friend-agreed schedule proposals/confirmations and Admin host/venue assignment.
- `GET /api/matches/[matchId]`: Authoritative `MatchStateSnapshot`.
- `POST /api/matches/[matchId]/lifecycle`: Host/Admin transitions (`START`, `PAUSE`, `RESUME`, `INNINGS_BREAK`, `START_SECOND_INNINGS`, `END`) with `expectedVersion`.
- `POST /api/matches/[matchId]/deliveries`: Host/Admin delivery progression with `idempotencyKey` and `expectedVersion` optimistic concurrency protection.
- `GET /api/realtime/matches/[matchId]`: Server-Sent Events (SSE) stream pushing live `match_state` updates to all connected viewers.
- `GET /api/standings`, `GET /api/stats`, `GET /api/awards`: Live leaderboard and trophy metrics.
- `GET|POST /api/admin`, `POST /api/admin/players/import`: Admin-only invitations, player registration, CSV import, settings, and audit logs.
