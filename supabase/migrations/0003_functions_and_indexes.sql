-- VIRTUAL IPL — Performance Indexes & Database Helper Functions

CREATE INDEX IF NOT EXISTS idx_fixtures_tournament_stage ON public.fixtures(tournament_id, stage, match_number);
CREATE INDEX IF NOT EXISTS idx_fixtures_status ON public.fixtures(status);
CREATE INDEX IF NOT EXISTS idx_deliveries_match_seq ON public.deliveries(match_id, innings_id, sequence_number);
CREATE INDEX IF NOT EXISTS idx_deliveries_idempotency ON public.deliveries(match_id, idempotency_key);
CREATE INDEX IF NOT EXISTS idx_squad_franchise ON public.squad_players(tournament_id, franchise_id);
CREATE INDEX IF NOT EXISTS idx_standings_order ON public.standings(tournament_id, points DESC, net_run_rate DESC);
CREATE INDEX IF NOT EXISTS idx_player_stats_runs ON public.player_tournament_stats(tournament_id, runs DESC);
CREATE INDEX IF NOT EXISTS idx_player_stats_wickets ON public.player_tournament_stats(tournament_id, wickets DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- Official IPL Net Run Rate calculation function
CREATE OR REPLACE FUNCTION public.compute_nrr(
  p_runs_for INT,
  p_balls_faced INT,
  p_runs_against INT,
  p_balls_bowled INT
) RETURNS NUMERIC AS $$
DECLARE
  for_rate NUMERIC := 0;
  against_rate NUMERIC := 0;
BEGIN
  IF p_balls_faced > 0 THEN
    for_rate := (p_runs_for::NUMERIC * 6.0) / p_balls_faced::NUMERIC;
  END IF;
  IF p_balls_bowled > 0 THEN
    against_rate := (p_runs_against::NUMERIC * 6.0) / p_balls_bowled::NUMERIC;
  END IF;
  RETURN ROUND(for_rate - against_rate, 3);
END;
$$ LANGUAGE plpgsql IMMUTABLE;
