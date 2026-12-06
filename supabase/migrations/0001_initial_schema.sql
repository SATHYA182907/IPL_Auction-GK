-- VIRTUAL IPL — Initial PostgreSQL Schema
-- All 25+ core tournament, franchise, simulation, and multiplayer tables.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom enums
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('ADMIN', 'FRANCHISE_OWNER', 'MATCH_HOST', 'SPECTATOR');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE match_stage AS ENUM ('LEAGUE', 'QUALIFIER_1', 'ELIMINATOR', 'QUALIFIER_2', 'FINAL');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE match_status AS ENUM ('UNSCHEDULED', 'PROPOSED', 'SCHEDULED', 'PRE_MATCH', 'LIVE', 'INNINGS_BREAK', 'PAUSED', 'COMPLETED', 'NO_RESULT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE player_role AS ENUM ('BATTER', 'BOWLER', 'ALL_ROUNDER', 'WICKET_KEEPER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. users
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_uid UUID UNIQUE,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  role user_role NOT NULL DEFAULT 'SPECTATOR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. tournaments
CREATE TABLE IF NOT EXISTS public.tournaments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  season_label TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT', 'ACTIVE', 'PLAYOFFS', 'COMPLETED')),
  overs_per_innings INT NOT NULL DEFAULT 20,
  max_overseas_xi INT NOT NULL DEFAULT 4,
  fixture_schedule_locked BOOLEAN NOT NULL DEFAULT FALSE,
  group_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. tournament_members
CREATE TABLE IF NOT EXISTS public.tournament_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'SPECTATOR',
  invited_by UUID REFERENCES public.users(id),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, user_id)
);

-- Private invitations
CREATE TABLE IF NOT EXISTS public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'FRANCHISE_OWNER',
  franchise_id UUID,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. venues (referenced by franchises & fixtures)
CREATE TABLE IF NOT EXISTS public.venues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'India',
  capacity INT NOT NULL DEFAULT 45000,
  pitch_pace_rating NUMERIC(4,2) NOT NULL DEFAULT 6.5,
  pitch_spin_rating NUMERIC(4,2) NOT NULL DEFAULT 6.0,
  pitch_bounce NUMERIC(4,2) NOT NULL DEFAULT 6.2,
  boundary_avg_meters INT NOT NULL DEFAULT 68,
  dew_likelihood NUMERIC(3,2) NOT NULL DEFAULT 0.45,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. franchises
CREATE TABLE IF NOT EXISTS public.franchises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  primary_color TEXT NOT NULL,
  secondary_color TEXT NOT NULL,
  accent_color TEXT NOT NULL,
  home_venue_id UUID REFERENCES public.venues(id),
  tagline TEXT,
  crest_variant TEXT NOT NULL,
  group_name TEXT CHECK (group_name IN ('A', 'B')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, code)
);

-- 5. franchise_owners (1 participant owns 1 franchise; 1 franchise has 1 owner)
CREATE TABLE IF NOT EXISTS public.franchise_owners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  franchise_id UUID NOT NULL UNIQUE REFERENCES public.franchises(id) ON DELETE CASCADE,
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. players
CREATE TABLE IF NOT EXISTS public.players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  country TEXT NOT NULL,
  nationality TEXT NOT NULL,
  batting_style TEXT NOT NULL CHECK (batting_style IN ('RIGHT_HAND', 'LEFT_HAND')),
  bowling_style TEXT NOT NULL,
  role player_role NOT NULL,
  is_overseas BOOLEAN NOT NULL DEFAULT FALSE,
  wicketkeeping_ability INT NOT NULL DEFAULT 10 CHECK (wicketkeeping_ability BETWEEN 0 AND 100),
  batting_rating INT NOT NULL CHECK (batting_rating BETWEEN 1 AND 100),
  bowling_rating INT NOT NULL CHECK (bowling_rating BETWEEN 1 AND 100),
  fielding_rating INT NOT NULL CHECK (fielding_rating BETWEEN 1 AND 100),
  powerplay_skill INT NOT NULL DEFAULT 70 CHECK (powerplay_skill BETWEEN 1 AND 100),
  death_skill INT NOT NULL DEFAULT 70 CHECK (death_skill BETWEEN 1 AND 100),
  spin_skill INT NOT NULL DEFAULT 70 CHECK (spin_skill BETWEEN 1 AND 100),
  pace_skill INT NOT NULL DEFAULT 70 CHECK (pace_skill BETWEEN 1 AND 100),
  career_peak_note TEXT,
  technical_strengths TEXT[] NOT NULL DEFAULT '{}',
  technical_weaknesses TEXT[] NOT NULL DEFAULT '{}',
  verified_stats JSONB, -- Separated verified historical stats (nullable)
  rating_source TEXT NOT NULL DEFAULT 'VIRTUAL_IPL_ESTIMATED_V1',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. squad_players
CREATE TABLE IF NOT EXISTS public.squad_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  franchise_id UUID NOT NULL REFERENCES public.franchises(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  jersey_number INT,
  acquisition_price_cr NUMERIC(6,2) NOT NULL DEFAULT 2.00,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (tournament_id, player_id)
);

-- 9. tournament_groups
CREATE TABLE IF NOT EXISTS public.tournament_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  group_code TEXT NOT NULL CHECK (group_code IN ('A', 'B')),
  franchise_id UUID NOT NULL REFERENCES public.franchises(id) ON DELETE CASCADE,
  seed_rank INT NOT NULL,
  repeat_pair_franchise_id UUID REFERENCES public.franchises(id),
  UNIQUE (tournament_id, franchise_id)
);

-- 10. fixtures
CREATE TABLE IF NOT EXISTS public.fixtures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  match_number INT NOT NULL,
  stage match_stage NOT NULL DEFAULT 'LEAGUE',
  home_franchise_id UUID REFERENCES public.franchises(id),
  away_franchise_id UUID REFERENCES public.franchises(id),
  venue_id UUID REFERENCES public.venues(id),
  host_user_id UUID REFERENCES public.users(id),
  scheduled_at TIMESTAMPTZ,
  proposed_at TIMESTAMPTZ,
  proposed_by UUID REFERENCES public.users(id),
  home_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  away_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  status match_status NOT NULL DEFAULT 'UNSCHEDULED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, match_number)
);

-- 11. playing_xis
CREATE TABLE IF NOT EXISTS public.playing_xis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  franchise_id UUID NOT NULL REFERENCES public.franchises(id) ON DELETE CASCADE,
  fixture_id UUID REFERENCES public.fixtures(id) ON DELETE CASCADE,
  player_ids UUID[] NOT NULL,
  captain_id UUID NOT NULL REFERENCES public.players(id),
  wicketkeeper_id UUID NOT NULL REFERENCES public.players(id),
  batting_order UUID[] NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'LOCKED')),
  locked_at TIMESTAMPTZ,
  updated_by UUID REFERENCES public.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. tactics
CREATE TABLE IF NOT EXISTS public.tactics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  franchise_id UUID NOT NULL REFERENCES public.franchises(id) ON DELETE CASCADE,
  fixture_id UUID REFERENCES public.fixtures(id) ON DELETE CASCADE,
  powerplay_approach TEXT NOT NULL DEFAULT 'BALANCED' CHECK (powerplay_approach IN ('CONSERVATIVE', 'BALANCED', 'AGGRESSIVE', 'ULTRA_ATTACK')),
  middle_approach TEXT NOT NULL DEFAULT 'BALANCED' CHECK (middle_approach IN ('ANCHOR', 'BALANCED', 'PRESSURE_SPIN', 'ACCELERATE')),
  death_approach TEXT NOT NULL DEFAULT 'ACCELERATE' CHECK (death_approach IN ('CONSOLIDATE', 'BALANCED', 'ACCELERATE', 'ALL_OUT')),
  risk_tolerance INT NOT NULL DEFAULT 50 CHECK (risk_tolerance BETWEEN 0 AND 100),
  preferred_matchups JSONB NOT NULL DEFAULT '{}'::jsonb,
  new_ball_priority TEXT NOT NULL DEFAULT 'SWING_STRIKE',
  spin_strategy TEXT NOT NULL DEFAULT 'CONTROL_MIDDLE',
  death_bowling_priority TEXT NOT NULL DEFAULT 'YORKER_PACE',
  bowling_rotation JSONB NOT NULL DEFAULT '[]'::jsonb,
  fielding_stance TEXT NOT NULL DEFAULT 'BALANCED' CHECK (fielding_stance IN ('AGGRESSIVE', 'BALANCED', 'DEFENSIVE', 'BOUNDARY_PROTECTION')),
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  updated_by UUID REFERENCES public.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. matches
CREATE TABLE IF NOT EXISTS public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id UUID NOT NULL UNIQUE REFERENCES public.fixtures(id) ON DELETE CASCADE,
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  engine_version TEXT NOT NULL DEFAULT '1.0.0',
  seed TEXT NOT NULL,
  status match_status NOT NULL DEFAULT 'SCHEDULED',
  version INT NOT NULL DEFAULT 1,
  toss_winner_franchise_id UUID REFERENCES public.franchises(id),
  toss_decision TEXT CHECK (toss_decision IN ('BAT', 'BOWL')),
  current_innings INT NOT NULL DEFAULT 1 CHECK (current_innings IN (1, 2)),
  weather_condition TEXT NOT NULL DEFAULT 'CLEAR',
  dew_factor NUMERIC(3,2) NOT NULL DEFAULT 0.35,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. innings
CREATE TABLE IF NOT EXISTS public.innings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  innings_number INT NOT NULL CHECK (innings_number IN (1, 2)),
  batting_franchise_id UUID NOT NULL REFERENCES public.franchises(id),
  bowling_franchise_id UUID NOT NULL REFERENCES public.franchises(id),
  total_runs INT NOT NULL DEFAULT 0,
  wickets INT NOT NULL DEFAULT 0,
  legal_balls INT NOT NULL DEFAULT 0,
  extras_wides INT NOT NULL DEFAULT 0,
  extras_noballs INT NOT NULL DEFAULT 0,
  extras_byes INT NOT NULL DEFAULT 0,
  extras_legbyes INT NOT NULL DEFAULT 0,
  target_runs INT,
  striker_id UUID REFERENCES public.players(id),
  non_striker_id UUID REFERENCES public.players(id),
  current_bowler_id UUID REFERENCES public.players(id),
  free_hit_next BOOLEAN NOT NULL DEFAULT FALSE,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (match_id, innings_number)
);

-- 15. deliveries (authoritative immutable ledger)
CREATE TABLE IF NOT EXISTS public.deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  innings_id UUID NOT NULL REFERENCES public.innings(id) ON DELETE CASCADE,
  sequence_number INT NOT NULL,
  over_number INT NOT NULL,
  ball_in_over INT NOT NULL,
  is_legal_delivery BOOLEAN NOT NULL DEFAULT TRUE,
  striker_id UUID NOT NULL REFERENCES public.players(id),
  non_striker_id UUID NOT NULL REFERENCES public.players(id),
  bowler_id UUID NOT NULL REFERENCES public.players(id),
  runs_batter INT NOT NULL DEFAULT 0,
  runs_extras INT NOT NULL DEFAULT 0,
  extra_type TEXT CHECK (extra_type IN ('WIDE', 'NO_BALL', 'BYE', 'LEG_BYE')),
  is_boundary_four BOOLEAN NOT NULL DEFAULT FALSE,
  is_boundary_six BOOLEAN NOT NULL DEFAULT FALSE,
  is_wicket BOOLEAN NOT NULL DEFAULT FALSE,
  wicket_type TEXT CHECK (wicket_type IN ('BOWLED', 'CAUGHT', 'LBW', 'RUN_OUT', 'STUMPED', 'HIT_WICKET')),
  dismissed_player_id UUID REFERENCES public.players(id),
  fielder_id UUID REFERENCES public.players(id),
  commentary TEXT NOT NULL,
  engine_context JSONB NOT NULL DEFAULT '{}'::jsonb,
  idempotency_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (match_id, idempotency_key),
  UNIQUE (innings_id, sequence_number)
);

-- 16. batter_innings
CREATE TABLE IF NOT EXISTS public.batter_innings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  innings_id UUID NOT NULL REFERENCES public.innings(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id),
  batting_position INT NOT NULL,
  runs INT NOT NULL DEFAULT 0,
  balls_faced INT NOT NULL DEFAULT 0,
  fours INT NOT NULL DEFAULT 0,
  sixes INT NOT NULL DEFAULT 0,
  is_out BOOLEAN NOT NULL DEFAULT FALSE,
  dismissal_text TEXT,
  bowler_id UUID REFERENCES public.players(id),
  fielder_id UUID REFERENCES public.players(id),
  UNIQUE (innings_id, player_id)
);

-- 17. bowling_figures
CREATE TABLE IF NOT EXISTS public.bowling_figures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  innings_id UUID NOT NULL REFERENCES public.innings(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id),
  legal_balls INT NOT NULL DEFAULT 0,
  maidens INT NOT NULL DEFAULT 0,
  runs_conceded INT NOT NULL DEFAULT 0,
  wickets INT NOT NULL DEFAULT 0,
  wides INT NOT NULL DEFAULT 0,
  noballs INT NOT NULL DEFAULT 0,
  dot_balls INT NOT NULL DEFAULT 0,
  UNIQUE (innings_id, player_id)
);

-- 18. partnerships
CREATE TABLE IF NOT EXISTS public.partnerships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  innings_id UUID NOT NULL REFERENCES public.innings(id) ON DELETE CASCADE,
  wicket_number INT NOT NULL,
  batter1_id UUID NOT NULL REFERENCES public.players(id),
  batter2_id UUID NOT NULL REFERENCES public.players(id),
  runs INT NOT NULL DEFAULT 0,
  balls INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (innings_id, wicket_number)
);

-- 19. fall_of_wickets
CREATE TABLE IF NOT EXISTS public.fall_of_wickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  innings_id UUID NOT NULL REFERENCES public.innings(id) ON DELETE CASCADE,
  wicket_number INT NOT NULL,
  score_at_fall INT NOT NULL,
  over_at_fall TEXT NOT NULL,
  dismissed_player_id UUID NOT NULL REFERENCES public.players(id),
  UNIQUE (innings_id, wicket_number)
);

-- 20. match_results
CREATE TABLE IF NOT EXISTS public.match_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL UNIQUE REFERENCES public.matches(id) ON DELETE CASCADE,
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  winner_franchise_id UUID REFERENCES public.franchises(id),
  loser_franchise_id UUID REFERENCES public.franchises(id),
  is_tie BOOLEAN NOT NULL DEFAULT FALSE,
  is_no_result BOOLEAN NOT NULL DEFAULT FALSE,
  margin_text TEXT NOT NULL,
  player_of_match_id UUID REFERENCES public.players(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 21. standings
CREATE TABLE IF NOT EXISTS public.standings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  franchise_id UUID NOT NULL REFERENCES public.franchises(id) ON DELETE CASCADE,
  played INT NOT NULL DEFAULT 0,
  won INT NOT NULL DEFAULT 0,
  lost INT NOT NULL DEFAULT 0,
  no_result INT NOT NULL DEFAULT 0,
  tied INT NOT NULL DEFAULT 0,
  points INT NOT NULL DEFAULT 0,
  runs_for INT NOT NULL DEFAULT 0,
  balls_faced INT NOT NULL DEFAULT 0,
  runs_against INT NOT NULL DEFAULT 0,
  balls_bowled INT NOT NULL DEFAULT 0,
  net_run_rate NUMERIC(6,3) NOT NULL DEFAULT 0.000,
  form_last_five TEXT[] NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, franchise_id)
);

-- 22. player_tournament_stats
CREATE TABLE IF NOT EXISTS public.player_tournament_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  franchise_id UUID NOT NULL REFERENCES public.franchises(id) ON DELETE CASCADE,
  matches INT NOT NULL DEFAULT 0,
  innings_batted INT NOT NULL DEFAULT 0,
  runs INT NOT NULL DEFAULT 0,
  balls_faced INT NOT NULL DEFAULT 0,
  highest_score INT NOT NULL DEFAULT 0,
  not_outs INT NOT NULL DEFAULT 0,
  fours INT NOT NULL DEFAULT 0,
  sixes INT NOT NULL DEFAULT 0,
  fifties INT NOT NULL DEFAULT 0,
  hundreds INT NOT NULL DEFAULT 0,
  innings_bowled INT NOT NULL DEFAULT 0,
  balls_bowled INT NOT NULL DEFAULT 0,
  runs_conceded INT NOT NULL DEFAULT 0,
  wickets INT NOT NULL DEFAULT 0,
  dot_balls INT NOT NULL DEFAULT 0,
  five_wickets INT NOT NULL DEFAULT 0,
  best_bowling_wickets INT NOT NULL DEFAULT 0,
  best_bowling_runs INT NOT NULL DEFAULT 999,
  catches INT NOT NULL DEFAULT 0,
  stumpings INT NOT NULL DEFAULT 0,
  run_outs INT NOT NULL DEFAULT 0,
  mvp_points NUMERIC(8,2) NOT NULL DEFAULT 0,
  UNIQUE (tournament_id, player_id)
);

-- 23. awards
CREATE TABLE IF NOT EXISTS public.awards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  award_key TEXT NOT NULL,
  award_title TEXT NOT NULL,
  player_id UUID REFERENCES public.players(id),
  franchise_id UUID REFERENCES public.franchises(id),
  metric_value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, award_key)
);

-- 24. notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 25. audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID REFERENCES public.tournaments(id) ON DELETE SET NULL,
  actor_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
