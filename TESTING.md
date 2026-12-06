# Testing & Deployment

## Test Suites (`TESTING.md`)
- **Unit Tests** (`tests/unit/`): Deterministic simulation invariants, target chase termination, bowler 4-over cap, NRR all-out rule, 74-match IPL schedule validation, Playing XI validation.
- **Integration Tests** (`tests/integration/`): RBAC host vs spectator enforcement, idempotency key deduplication, optimistic concurrency version conflicts, full 2-innings persistence, standings & award updates.
- **Browser E2E Tests** (`tests/e2e/`): Multi-role Playwright flows (login, owner XI edits, host live delivery progression, real-time multi-tab sync, responsive layout).

## Deployment (`DEPLOYMENT.md`)
1. Provision a Supabase project and apply `supabase/migrations/*.sql`.
2. Configure `.env.local` or hosting environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`).
3. Build and start with `pnpm build && pnpm start`.
