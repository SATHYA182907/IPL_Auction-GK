# Database Schema

Supabase PostgreSQL migrations are located in `supabase/migrations/`:
- `0001_initial_schema.sql`: Core 25+ tables (`users`, `tournaments`, `tournament_members`, `invitations`, `venues`, `franchises`, `franchise_owners`, `players`, `squad_players`, `tournament_groups`, `fixtures`, `playing_xis`, `tactics`, `matches`, `innings`, `deliveries`, `batter_innings`, `bowling_figures`, `partnerships`, `fall_of_wickets`, `match_results`, `standings`, `player_tournament_stats`, `awards`, `notifications`, `audit_logs`).
- `0002_rls_policies.sql`: Strict Row Level Security policies enforcing owner-only XI/tactics edits, confidential tactics isolation, personal notifications, and admin-only audit/invite access.
- `0003_functions_and_indexes.sql`: Composite query indexes and `public.compute_nrr(...)` function.

Local development mirrors this normalized relational schema inside `.data/virtual-ipl.db` via Node's built-in `node:sqlite`. The `deliveries` table is the immutable authoritative ledger of every match.
