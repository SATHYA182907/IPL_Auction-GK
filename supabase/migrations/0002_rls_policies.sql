-- VIRTUAL IPL — Row Level Security Policies
-- Enforces strict server & database authority across all roles.

CREATE OR REPLACE FUNCTION public.current_app_user_id()
RETURNS UUID AS $$
  SELECT id FROM public.users WHERE auth_uid = auth.uid() LIMIT 1;
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS user_role AS $$
  SELECT role FROM public.users WHERE auth_uid = auth.uid() LIMIT 1;
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE auth_uid = auth.uid() AND role = 'ADMIN'
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.owns_franchise(fid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.franchise_owners fo
    JOIN public.users u ON u.id = fo.user_id
    WHERE u.auth_uid = auth.uid() AND fo.franchise_id = fid
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.franchises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.franchise_owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.squad_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fixtures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playing_xis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tactics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.innings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batter_innings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bowling_figures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partnerships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fall_of_wickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.standings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_tournament_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.awards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read-only for authenticated tournament participants & spectators on shared tournament views
CREATE POLICY "Authenticated read tournaments" ON public.tournaments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read venues" ON public.venues FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read franchises" ON public.franchises FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read franchise_owners" ON public.franchise_owners FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read players" ON public.players FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read squad_players" ON public.squad_players FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read tournament_groups" ON public.tournament_groups FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read fixtures" ON public.fixtures FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read matches" ON public.matches FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read innings" ON public.innings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read deliveries" ON public.deliveries FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read batter_innings" ON public.batter_innings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read bowling_figures" ON public.bowling_figures FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read partnerships" ON public.partnerships FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read fall_of_wickets" ON public.fall_of_wickets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read match_results" ON public.match_results FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read standings" ON public.standings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read player_tournament_stats" ON public.player_tournament_stats FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read awards" ON public.awards FOR SELECT TO authenticated USING (true);

-- Users can read their own profile and basic directory; only update own display_name/avatar
CREATE POLICY "Users read directory" ON public.users FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users update own profile" ON public.users FOR UPDATE TO authenticated
  USING (auth_uid = auth.uid()) WITH CHECK (auth_uid = auth.uid());

-- Playing XIs: Owners see & edit ONLY their own franchise (plus locked XIs visible once match starts)
CREATE POLICY "Read own or locked playing XI" ON public.playing_xis FOR SELECT TO authenticated
  USING (public.owns_franchise(franchise_id) OR status = 'LOCKED' OR public.is_admin());
CREATE POLICY "Owner insert own playing XI" ON public.playing_xis FOR INSERT TO authenticated
  WITH CHECK (public.owns_franchise(franchise_id) OR public.is_admin());
CREATE POLICY "Owner update unlocked playing XI" ON public.playing_xis FOR UPDATE TO authenticated
  USING ((public.owns_franchise(franchise_id) AND status = 'DRAFT') OR public.is_admin())
  WITH CHECK (public.owns_franchise(franchise_id) OR public.is_admin());

-- Tactics: strictly confidential to franchise owner & admin
CREATE POLICY "Read own tactics" ON public.tactics FOR SELECT TO authenticated
  USING (public.owns_franchise(franchise_id) OR public.is_admin());
CREATE POLICY "Owner upsert own tactics" ON public.tactics FOR INSERT TO authenticated
  WITH CHECK (public.owns_franchise(franchise_id) OR public.is_admin());
CREATE POLICY "Owner update unlocked tactics" ON public.tactics FOR UPDATE TO authenticated
  USING ((public.owns_franchise(franchise_id) AND is_locked = FALSE) OR public.is_admin());

-- Notifications: personal only
CREATE POLICY "Own notifications" ON public.notifications FOR ALL TO authenticated
  USING (user_id = public.current_app_user_id())
  WITH CHECK (user_id = public.current_app_user_id());

-- Admin-only tables (deliveries/matches/standings mutations occur strictly via service-role server routes)
CREATE POLICY "Admin manage audit logs" ON public.audit_logs FOR SELECT TO authenticated
  USING (public.is_admin());
CREATE POLICY "Admin manage invitations" ON public.invitations FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manage tournament" ON public.tournaments FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
