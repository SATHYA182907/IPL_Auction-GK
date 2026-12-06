import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import type { DatabaseSync as NodeDatabaseSync } from "node:sqlite";
import { FRANCHISE_CONFIGS, DEFAULT_GROUP_CONFIG } from "@/config/franchises";
import { SEED_PLAYERS } from "@/config/seedPlayers";
import { generateIPL74Schedule } from "@/features/fixtures/fixtureGenerator";
import { validatePlayingXI } from "@/features/playing-xi/xiValidator";
import {
  resolveNextDelivery,
  SIMULATION_ENGINE_VERSION,
} from "@/engine/match-state/deliveryResolver";
import {
  calculateNRR,
  computeTournamentAwards,
  effectiveBallsForNRR,
  sortStandings,
} from "@/engine/analytics/standingsAndAwards";
import { hashPassword, verifyPassword } from "@/lib/auth/crypto";
import { matchPubSub } from "@/lib/realtime/matchPubSub";
import type {
  AppUser,
  AuditLogEntry,
  AwardEntry,
  BatterInnings,
  BowlingFigure,
  DeliveryRecord,
  FallOfWicket,
  Fixture,
  Franchise,
  InningsState,
  InvitationRecord,
  MatchResult,
  MatchStage,
  MatchStateSnapshot,
  MatchStatus,
  Partnership,
  Player,
  PlayerTournamentStat,
  PlayingXI,
  SquadPlayer,
  StandingRow,
  TeamTactics,
  Tournament,
  UserRole,
  Venue,
} from "@/types/cricket";

function getDbPath(): string {
  if (process.env.VIRTUAL_IPL_DB_PATH) {
    return process.env.VIRTUAL_IPL_DB_PATH;
  }
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), "virtual-ipl.db");
  }
  const localDir = path.join(process.cwd(), ".data");
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    fs.accessSync(localDir, fs.constants.W_OK);
    return path.join(localDir, "virtual-ipl.db");
  } catch {
    return path.join(os.tmpdir(), "virtual-ipl.db");
  }
}

function openSqliteDatabase(dbPath: string): NodeDatabaseSync {
  const getBuiltin = (
    process as unknown as {
      getBuiltinModule?: (id: string) => unknown;
    }
  ).getBuiltinModule;

  const sqlite = (
    getBuiltin
      ? getBuiltin("node:sqlite")
      : (Function("return require")() as NodeRequire)("node:sqlite")
  ) as {
    DatabaseSync: new (loc: string) => NodeDatabaseSync;
  };

  if (!sqlite?.DatabaseSync) {
    throw new Error("Built-in node:sqlite module is unavailable in this Node runtime.");
  }

  return new sqlite.DatabaseSync(dbPath);
}

function uid(): string {
  return crypto.randomUUID();
}

export class LocalTournamentStore {
  private db: NodeDatabaseSync;

  constructor(dbPath = getDbPath()) {
    if (dbPath !== ":memory:") {
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
    this.db = openSqliteDatabase(dbPath);
    try {
      this.db.exec("PRAGMA journal_mode = WAL;");
    } catch {
      // Fallback to default journal mode if WAL is unsupported
    }
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.initSchema();
    this.seedIfEmpty();
  }

  private initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        display_name TEXT NOT NULL,
        avatar_url TEXT,
        role TEXT NOT NULL DEFAULT 'SPECTATOR',
        reset_token TEXT,
        reset_expires_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tournaments (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        season_label TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'ACTIVE',
        overs_per_innings INTEGER NOT NULL DEFAULT 20,
        max_overseas_xi INTEGER NOT NULL DEFAULT 4,
        fixture_schedule_locked INTEGER NOT NULL DEFAULT 0,
        group_config_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS invitations (
        id TEXT PRIMARY KEY,
        tournament_id TEXT NOT NULL,
        email TEXT NOT NULL,
        role TEXT NOT NULL,
        franchise_id TEXT,
        token TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        accepted_at TEXT,
        created_by TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS venues (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        city TEXT NOT NULL,
        country TEXT NOT NULL DEFAULT 'India',
        capacity INTEGER NOT NULL,
        pitch_pace_rating REAL NOT NULL,
        pitch_spin_rating REAL NOT NULL,
        pitch_bounce REAL NOT NULL,
        boundary_avg_meters INTEGER NOT NULL,
        dew_likelihood REAL NOT NULL
      );

      CREATE TABLE IF NOT EXISTS franchises (
        id TEXT PRIMARY KEY,
        tournament_id TEXT NOT NULL,
        code TEXT NOT NULL,
        name TEXT NOT NULL,
        short_name TEXT NOT NULL,
        primary_color TEXT NOT NULL,
        secondary_color TEXT NOT NULL,
        accent_color TEXT NOT NULL,
        home_venue_id TEXT NOT NULL,
        tagline TEXT NOT NULL,
        crest_variant TEXT NOT NULL,
        group_name TEXT NOT NULL,
        UNIQUE (tournament_id, code)
      );

      CREATE TABLE IF NOT EXISTS franchise_owners (
        id TEXT PRIMARY KEY,
        tournament_id TEXT NOT NULL,
        franchise_id TEXT NOT NULL UNIQUE,
        user_id TEXT NOT NULL UNIQUE,
        assigned_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS players (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        country TEXT NOT NULL,
        nationality TEXT NOT NULL,
        batting_style TEXT NOT NULL,
        bowling_style TEXT NOT NULL,
        role TEXT NOT NULL,
        is_overseas INTEGER NOT NULL DEFAULT 0,
        wicketkeeping_ability INTEGER NOT NULL DEFAULT 10,
        batting_rating INTEGER NOT NULL,
        bowling_rating INTEGER NOT NULL,
        fielding_rating INTEGER NOT NULL,
        powerplay_skill INTEGER NOT NULL,
        death_skill INTEGER NOT NULL,
        spin_skill INTEGER NOT NULL,
        pace_skill INTEGER NOT NULL,
        career_peak_note TEXT NOT NULL,
        technical_strengths_json TEXT NOT NULL,
        technical_weaknesses_json TEXT NOT NULL,
        verified_stats_json TEXT,
        rating_source TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS squad_players (
        id TEXT PRIMARY KEY,
        tournament_id TEXT NOT NULL,
        franchise_id TEXT NOT NULL,
        player_id TEXT NOT NULL,
        jersey_number INTEGER NOT NULL,
        acquisition_price_cr REAL NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        UNIQUE (tournament_id, player_id)
      );

      CREATE TABLE IF NOT EXISTS fixtures (
        id TEXT PRIMARY KEY,
        tournament_id TEXT NOT NULL,
        match_number INTEGER NOT NULL,
        stage TEXT NOT NULL,
        home_franchise_id TEXT,
        away_franchise_id TEXT,
        venue_id TEXT,
        host_user_id TEXT,
        scheduled_at TEXT,
        proposed_at TEXT,
        proposed_by TEXT,
        home_confirmed INTEGER NOT NULL DEFAULT 0,
        away_confirmed INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'UNSCHEDULED',
        UNIQUE (tournament_id, match_number)
      );

      CREATE TABLE IF NOT EXISTS playing_xis (
        id TEXT PRIMARY KEY,
        tournament_id TEXT NOT NULL,
        franchise_id TEXT NOT NULL,
        fixture_id TEXT,
        player_ids_json TEXT NOT NULL,
        captain_id TEXT NOT NULL,
        wicketkeeper_id TEXT NOT NULL,
        batting_order_json TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'DRAFT',
        locked_at TEXT,
        updated_by TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tactics (
        id TEXT PRIMARY KEY,
        tournament_id TEXT NOT NULL,
        franchise_id TEXT NOT NULL,
        fixture_id TEXT,
        powerplay_approach TEXT NOT NULL,
        middle_approach TEXT NOT NULL,
        death_approach TEXT NOT NULL,
        risk_tolerance INTEGER NOT NULL,
        preferred_matchups_json TEXT NOT NULL,
        new_ball_priority TEXT NOT NULL,
        spin_strategy TEXT NOT NULL,
        death_bowling_priority TEXT NOT NULL,
        bowling_rotation_json TEXT NOT NULL,
        fielding_stance TEXT NOT NULL,
        is_locked INTEGER NOT NULL DEFAULT 0,
        updated_by TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS matches (
        id TEXT PRIMARY KEY,
        fixture_id TEXT NOT NULL UNIQUE,
        tournament_id TEXT NOT NULL,
        engine_version TEXT NOT NULL,
        seed TEXT NOT NULL,
        status TEXT NOT NULL,
        version INTEGER NOT NULL DEFAULT 1,
        toss_winner_franchise_id TEXT,
        toss_decision TEXT,
        current_innings INTEGER NOT NULL DEFAULT 1,
        weather_condition TEXT NOT NULL DEFAULT 'CLEAR',
        dew_factor REAL NOT NULL DEFAULT 0.35,
        started_at TEXT,
        completed_at TEXT
      );

      CREATE TABLE IF NOT EXISTS innings (
        id TEXT PRIMARY KEY,
        match_id TEXT NOT NULL,
        innings_number INTEGER NOT NULL,
        batting_franchise_id TEXT NOT NULL,
        bowling_franchise_id TEXT NOT NULL,
        total_runs INTEGER NOT NULL DEFAULT 0,
        wickets INTEGER NOT NULL DEFAULT 0,
        legal_balls INTEGER NOT NULL DEFAULT 0,
        extras_wides INTEGER NOT NULL DEFAULT 0,
        extras_noballs INTEGER NOT NULL DEFAULT 0,
        extras_byes INTEGER NOT NULL DEFAULT 0,
        extras_legbyes INTEGER NOT NULL DEFAULT 0,
        target_runs INTEGER,
        striker_id TEXT,
        non_striker_id TEXT,
        current_bowler_id TEXT,
        free_hit_next INTEGER NOT NULL DEFAULT 0,
        is_completed INTEGER NOT NULL DEFAULT 0,
        UNIQUE (match_id, innings_number)
      );

      CREATE TABLE IF NOT EXISTS deliveries (
        id TEXT PRIMARY KEY,
        match_id TEXT NOT NULL,
        innings_id TEXT NOT NULL,
        sequence_number INTEGER NOT NULL,
        over_number INTEGER NOT NULL,
        ball_in_over INTEGER NOT NULL,
        is_legal_delivery INTEGER NOT NULL,
        striker_id TEXT NOT NULL,
        non_striker_id TEXT NOT NULL,
        bowler_id TEXT NOT NULL,
        runs_batter INTEGER NOT NULL,
        runs_extras INTEGER NOT NULL,
        extra_type TEXT,
        is_boundary_four INTEGER NOT NULL DEFAULT 0,
        is_boundary_six INTEGER NOT NULL DEFAULT 0,
        is_wicket INTEGER NOT NULL DEFAULT 0,
        wicket_type TEXT,
        dismissed_player_id TEXT,
        fielder_id TEXT,
        commentary TEXT NOT NULL,
        idempotency_key TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE (match_id, idempotency_key),
        UNIQUE (innings_id, sequence_number)
      );

      CREATE TABLE IF NOT EXISTS batter_innings (
        id TEXT PRIMARY KEY,
        match_id TEXT NOT NULL,
        innings_id TEXT NOT NULL,
        player_id TEXT NOT NULL,
        batting_position INTEGER NOT NULL,
        runs INTEGER NOT NULL DEFAULT 0,
        balls_faced INTEGER NOT NULL DEFAULT 0,
        fours INTEGER NOT NULL DEFAULT 0,
        sixes INTEGER NOT NULL DEFAULT 0,
        is_out INTEGER NOT NULL DEFAULT 0,
        dismissal_text TEXT,
        bowler_id TEXT,
        fielder_id TEXT,
        UNIQUE (innings_id, player_id)
      );

      CREATE TABLE IF NOT EXISTS bowling_figures (
        id TEXT PRIMARY KEY,
        match_id TEXT NOT NULL,
        innings_id TEXT NOT NULL,
        player_id TEXT NOT NULL,
        legal_balls INTEGER NOT NULL DEFAULT 0,
        maidens INTEGER NOT NULL DEFAULT 0,
        runs_conceded INTEGER NOT NULL DEFAULT 0,
        wickets INTEGER NOT NULL DEFAULT 0,
        wides INTEGER NOT NULL DEFAULT 0,
        noballs INTEGER NOT NULL DEFAULT 0,
        dot_balls INTEGER NOT NULL DEFAULT 0,
        UNIQUE (innings_id, player_id)
      );

      CREATE TABLE IF NOT EXISTS partnerships (
        id TEXT PRIMARY KEY,
        match_id TEXT NOT NULL,
        innings_id TEXT NOT NULL,
        wicket_number INTEGER NOT NULL,
        batter1_id TEXT NOT NULL,
        batter2_id TEXT NOT NULL,
        runs INTEGER NOT NULL DEFAULT 0,
        balls INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        UNIQUE (innings_id, wicket_number)
      );

      CREATE TABLE IF NOT EXISTS fall_of_wickets (
        id TEXT PRIMARY KEY,
        match_id TEXT NOT NULL,
        innings_id TEXT NOT NULL,
        wicket_number INTEGER NOT NULL,
        score_at_fall INTEGER NOT NULL,
        over_at_fall TEXT NOT NULL,
        dismissed_player_id TEXT NOT NULL,
        UNIQUE (innings_id, wicket_number)
      );

      CREATE TABLE IF NOT EXISTS match_results (
        id TEXT PRIMARY KEY,
        match_id TEXT NOT NULL UNIQUE,
        tournament_id TEXT NOT NULL,
        winner_franchise_id TEXT,
        loser_franchise_id TEXT,
        is_tie INTEGER NOT NULL DEFAULT 0,
        is_no_result INTEGER NOT NULL DEFAULT 0,
        margin_text TEXT NOT NULL,
        player_of_match_id TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS standings (
        id TEXT PRIMARY KEY,
        tournament_id TEXT NOT NULL,
        franchise_id TEXT NOT NULL,
        played INTEGER NOT NULL DEFAULT 0,
        won INTEGER NOT NULL DEFAULT 0,
        lost INTEGER NOT NULL DEFAULT 0,
        no_result INTEGER NOT NULL DEFAULT 0,
        tied INTEGER NOT NULL DEFAULT 0,
        points INTEGER NOT NULL DEFAULT 0,
        runs_for INTEGER NOT NULL DEFAULT 0,
        balls_faced INTEGER NOT NULL DEFAULT 0,
        runs_against INTEGER NOT NULL DEFAULT 0,
        balls_bowled INTEGER NOT NULL DEFAULT 0,
        net_run_rate REAL NOT NULL DEFAULT 0.0,
        form_last_five_json TEXT NOT NULL DEFAULT '[]',
        UNIQUE (tournament_id, franchise_id)
      );

      CREATE TABLE IF NOT EXISTS player_tournament_stats (
        id TEXT PRIMARY KEY,
        tournament_id TEXT NOT NULL,
        player_id TEXT NOT NULL,
        franchise_id TEXT NOT NULL,
        matches INTEGER NOT NULL DEFAULT 0,
        innings_batted INTEGER NOT NULL DEFAULT 0,
        runs INTEGER NOT NULL DEFAULT 0,
        balls_faced INTEGER NOT NULL DEFAULT 0,
        highest_score INTEGER NOT NULL DEFAULT 0,
        not_outs INTEGER NOT NULL DEFAULT 0,
        fours INTEGER NOT NULL DEFAULT 0,
        sixes INTEGER NOT NULL DEFAULT 0,
        fifties INTEGER NOT NULL DEFAULT 0,
        hundreds INTEGER NOT NULL DEFAULT 0,
        innings_bowled INTEGER NOT NULL DEFAULT 0,
        balls_bowled INTEGER NOT NULL DEFAULT 0,
        runs_conceded INTEGER NOT NULL DEFAULT 0,
        wickets INTEGER NOT NULL DEFAULT 0,
        dot_balls INTEGER NOT NULL DEFAULT 0,
        five_wickets INTEGER NOT NULL DEFAULT 0,
        best_bowling_wickets INTEGER NOT NULL DEFAULT 0,
        best_bowling_runs INTEGER NOT NULL DEFAULT 999,
        catches INTEGER NOT NULL DEFAULT 0,
        stumpings INTEGER NOT NULL DEFAULT 0,
        run_outs INTEGER NOT NULL DEFAULT 0,
        mvp_points REAL NOT NULL DEFAULT 0,
        UNIQUE (tournament_id, player_id)
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        tournament_id TEXT,
        actor_user_id TEXT,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT,
        metadata_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  }

  private seedIfEmpty() {
    const countRow = this.db
      .prepare("SELECT COUNT(*) as c FROM tournaments")
      .get() as { c: number };
    if (countRow.c > 0) return;

    const now = new Date().toISOString();
    const tournamentId = "tourn-vipl-2026";
    const defaultPwHash = hashPassword("VirtualIPL@2026");

    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db
        .prepare(
          `INSERT INTO tournaments (id, name, season_label, status, overs_per_innings, max_overseas_xi, fixture_schedule_locked, group_config_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          tournamentId,
          "VIRTUAL IPL 2026",
          "Season 2026",
          "ACTIVE",
          20,
          4,
          1,
          JSON.stringify(DEFAULT_GROUP_CONFIG),
          now
        );

      // Core staff accounts
      const adminId = "user-admin";
      const hostId = "user-host";
      const spectatorId = "user-spectator";
      const insertUser = this.db.prepare(
        `INSERT INTO users (id, email, password_hash, display_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)`
      );
      insertUser.run(adminId, "admin@virtualipl.gg", defaultPwHash, "Commissioner Aarav", "ADMIN", now);
      insertUser.run(hostId, "host@virtualipl.gg", defaultPwHash, "Broadcast Host Vikram", "MATCH_HOST", now);
      insertUser.run(spectatorId, "spectator@virtualipl.gg", defaultPwHash, "Guest Spectator", "SPECTATOR", now);

      const ownerNames: Record<string, string> = {
        CSK: "Karthik Sundaram",
        MI: "Rohan Ambani",
        RCB: "Siddharth Rao",
        KKR: "Arjun Chatterjee",
        SRH: "Kavya Reddy",
        RR: "Devansh Rathore",
        DC: "Kabir Malhotra",
        PBKS: "Harman Gill",
        GT: "Pranav Patel",
        LSG: "Vikramaditya Tiwari",
      };

      const franchiseIdByCode = new Map<string, string>();
      const venueIdByCode = new Map<string, string>();

      for (const cfg of FRANCHISE_CONFIGS) {
        const venueId = `venue-${cfg.code.toLowerCase()}`;
        const franchiseId = `franchise-${cfg.code.toLowerCase()}`;
        const ownerUserId = `user-owner-${cfg.code.toLowerCase()}`;
        franchiseIdByCode.set(cfg.code, franchiseId);
        venueIdByCode.set(cfg.code, venueId);

        this.db
          .prepare(
            `INSERT INTO venues (id, name, city, country, capacity, pitch_pace_rating, pitch_spin_rating, pitch_bounce, boundary_avg_meters, dew_likelihood)
             VALUES (?, ?, ?, 'India', ?, ?, ?, ?, ?, ?)`
          )
          .run(
            venueId,
            cfg.venue.name,
            cfg.venue.city,
            cfg.venue.capacity,
            cfg.venue.pitchPaceRating,
            cfg.venue.pitchSpinRating,
            cfg.venue.pitchBounce,
            cfg.venue.boundaryAvgMeters,
            cfg.venue.dewLikelihood
          );

        this.db
          .prepare(
            `INSERT INTO franchises (id, tournament_id, code, name, short_name, primary_color, secondary_color, accent_color, home_venue_id, tagline, crest_variant, group_name)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            franchiseId,
            tournamentId,
            cfg.code,
            cfg.name,
            cfg.shortName,
            cfg.primaryColor,
            cfg.secondaryColor,
            cfg.accentColor,
            venueId,
            cfg.tagline,
            cfg.crestVariant,
            cfg.groupName
          );

        insertUser.run(
          ownerUserId,
          `${cfg.code.toLowerCase()}@virtualipl.gg`,
          defaultPwHash,
          ownerNames[cfg.code] ?? `${cfg.code} Owner`,
          "FRANCHISE_OWNER",
          now
        );

        this.db
          .prepare(
            `INSERT INTO franchise_owners (id, tournament_id, franchise_id, user_id, assigned_at) VALUES (?, ?, ?, ?, ?)`
          )
          .run(uid(), tournamentId, franchiseId, ownerUserId, now);

        this.db
          .prepare(
            `INSERT INTO standings (id, tournament_id, franchise_id, form_last_five_json) VALUES (?, ?, ?, '[]')`
          )
          .run(uid(), tournamentId, franchiseId);
      }

      // Players & Squads
      const playersByFranchise = new Map<string, Array<Player & { franchiseCode: string }>>();
      const insertPlayer = this.db.prepare(
        `INSERT INTO players (
          id, full_name, country, nationality, batting_style, bowling_style, role, is_overseas,
          wicketkeeping_ability, batting_rating, bowling_rating, fielding_rating,
          powerplay_skill, death_skill, spin_skill, pace_skill, career_peak_note,
          technical_strengths_json, technical_weaknesses_json, verified_stats_json, rating_source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const insertSquad = this.db.prepare(
        `INSERT INTO squad_players (id, tournament_id, franchise_id, player_id, jersey_number, acquisition_price_cr, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 1)`
      );
      const insertStat = this.db.prepare(
        `INSERT INTO player_tournament_stats (id, tournament_id, player_id, franchise_id) VALUES (?, ?, ?, ?)`
      );

      for (const sp of SEED_PLAYERS) {
        const playerId = uid();
        const franchiseId = franchiseIdByCode.get(sp.franchiseCode)!;
        insertPlayer.run(
          playerId,
          sp.fullName,
          sp.country,
          sp.nationality,
          sp.battingStyle,
          sp.bowlingStyle,
          sp.role,
          sp.isOverseas ? 1 : 0,
          sp.wicketkeepingAbility,
          sp.battingRating,
          sp.bowlingRating,
          sp.fieldingRating,
          sp.powerplaySkill,
          sp.deathSkill,
          sp.spinSkill,
          sp.paceSkill,
          sp.careerPeakNote,
          JSON.stringify(sp.technicalStrengths),
          JSON.stringify(sp.technicalWeaknesses),
          sp.verifiedStats ? JSON.stringify(sp.verifiedStats) : null,
          "VIRTUAL_IPL_ESTIMATED_V1"
        );
        insertSquad.run(
          uid(),
          tournamentId,
          franchiseId,
          playerId,
          sp.jerseyNumber,
          sp.acquisitionPriceCr
        );
        insertStat.run(uid(), tournamentId, playerId, franchiseId);

        const list = playersByFranchise.get(sp.franchiseCode) ?? [];
        list.push({
          id: playerId,
          franchiseCode: sp.franchiseCode,
          fullName: sp.fullName,
          country: sp.country,
          nationality: sp.nationality,
          battingStyle: sp.battingStyle,
          bowlingStyle: sp.bowlingStyle,
          role: sp.role,
          isOverseas: sp.isOverseas,
          wicketkeepingAbility: sp.wicketkeepingAbility,
          battingRating: sp.battingRating,
          bowlingRating: sp.bowlingRating,
          fieldingRating: sp.fieldingRating,
          powerplaySkill: sp.powerplaySkill,
          deathSkill: sp.deathSkill,
          spinSkill: sp.spinSkill,
          paceSkill: sp.paceSkill,
          careerPeakNote: sp.careerPeakNote,
          technicalStrengths: sp.technicalStrengths,
          technicalWeaknesses: sp.technicalWeaknesses,
          verifiedStats: sp.verifiedStats,
          ratingSource: "VIRTUAL_IPL_ESTIMATED_V1",
        });
        playersByFranchise.set(sp.franchiseCode, list);
      }

      // Default valid Playing XI & Tactics for each franchise
      for (const cfg of FRANCHISE_CONFIGS) {
        const franchiseId = franchiseIdByCode.get(cfg.code)!;
        const squad = playersByFranchise.get(cfg.code)!;

        // Pick balanced XI: up to 4 overseas, ensure >=1 WK, >=5 bowlers/AR
        const wks = squad.filter((p) => p.role === "WICKET_KEEPER");
        const bowlers = squad.filter((p) => p.role === "BOWLER");
        const allRounders = squad.filter((p) => p.role === "ALL_ROUNDER");
        const batters = squad.filter((p) => p.role === "BATTER");

        const picked: typeof squad = [];
        let overseasCount = 0;
        const tryAdd = (cand: (typeof squad)[0]) => {
          if (picked.length >= 11) return;
          if (picked.some((x) => x.id === cand.id)) return;
          if (cand.isOverseas && overseasCount >= 4) return;
          picked.push(cand);
          if (cand.isOverseas) overseasCount++;
        };

        if (wks[0]) tryAdd(wks[0]);
        for (const b of bowlers.slice(0, 4)) tryAdd(b);
        for (const ar of allRounders.slice(0, 3)) tryAdd(ar);
        for (const bat of batters) tryAdd(bat);
        for (const anyP of squad) tryAdd(anyP);

        // Order batters by battingRating descending, bowlers lower
        const ordered = [...picked].sort((a, b) => {
          const scoreA = a.role === "BOWLER" ? a.battingRating - 25 : a.battingRating;
          const scoreB = b.role === "BOWLER" ? b.battingRating - 25 : b.battingRating;
          return scoreB - scoreA;
        });

        const captain = ordered[0];
        const keeper =
          ordered.find((p) => p.role === "WICKET_KEEPER") ??
          ordered.reduce((best, curr) =>
            curr.wicketkeepingAbility > best.wicketkeepingAbility ? curr : best
          );

        this.db
          .prepare(
            `INSERT INTO playing_xis (id, tournament_id, franchise_id, fixture_id, player_ids_json, captain_id, wicketkeeper_id, batting_order_json, status, updated_at)
             VALUES (?, ?, ?, NULL, ?, ?, ?, ?, 'DRAFT', ?)`
          )
          .run(
            uid(),
            tournamentId,
            franchiseId,
            JSON.stringify(ordered.map((p) => p.id)),
            captain.id,
            keeper.id,
            JSON.stringify(ordered.map((p) => p.id)),
            now
          );

        const rotation = ordered
          .filter((p) => p.role === "BOWLER" || p.role === "ALL_ROUNDER")
          .sort((a, b) => b.bowlingRating - a.bowlingRating)
          .map((p) => p.id);

        this.db
          .prepare(
            `INSERT INTO tactics (
              id, tournament_id, franchise_id, fixture_id,
              powerplay_approach, middle_approach, death_approach, risk_tolerance,
              preferred_matchups_json, new_ball_priority, spin_strategy, death_bowling_priority,
              bowling_rotation_json, fielding_stance, is_locked, updated_at
            ) VALUES (?, ?, ?, NULL, 'AGGRESSIVE', 'BALANCED', 'ACCELERATE', 55, '{}', 'SWING_STRIKE', 'CONTROL_MIDDLE', 'YORKER_PACE', ?, 'BALANCED', 0, ?)`
          )
          .run(uid(), tournamentId, franchiseId, JSON.stringify(rotation), now);
      }

      // Generate 74-match IPL schedule
      const schedule = generateIPL74Schedule(DEFAULT_GROUP_CONFIG);
      const insertFixture = this.db.prepare(
        `INSERT INTO fixtures (id, tournament_id, match_number, stage, home_franchise_id, away_franchise_id, venue_id, host_user_id, scheduled_at, home_confirmed, away_confirmed, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      const baseDate = Date.now();
      for (const spec of schedule) {
        const homeId = spec.homeCode ? franchiseIdByCode.get(spec.homeCode)! : null;
        const awayId = spec.awayCode ? franchiseIdByCode.get(spec.awayCode)! : null;
        const venueId = spec.homeCode
          ? venueIdByCode.get(spec.homeCode)!
          : venueIdByCode.get("GT")!;
        const isFirstEight = spec.stage === "LEAGUE" && spec.matchNumber <= 8;
        const scheduledAt = isFirstEight
          ? new Date(baseDate + (spec.matchNumber - 1) * 24 * 60 * 60 * 1000).toISOString()
          : null;

        insertFixture.run(
          `fixture-${spec.matchNumber}`,
          tournamentId,
          spec.matchNumber,
          spec.stage,
          homeId,
          awayId,
          venueId,
          isFirstEight ? hostId : null,
          scheduledAt,
          isFirstEight ? 1 : 0,
          isFirstEight ? 1 : 0,
          isFirstEight ? "SCHEDULED" : "UNSCHEDULED"
        );
      }

      // Pre-initialize Match #1 shell in SCHEDULED state so /match/match-1 is ready to open immediately
      const f1 = this.db
        .prepare("SELECT * FROM fixtures WHERE id = 'fixture-1'")
        .get() as { id: string; home_franchise_id: string; away_franchise_id: string };
      if (f1) {
        this.db
          .prepare(
            `INSERT INTO matches (id, fixture_id, tournament_id, engine_version, seed, status, version, current_innings, weather_condition, dew_factor)
             VALUES ('match-1', ?, ?, ?, ?, 'SCHEDULED', 1, 1, 'CLEAR', 0.42)`
          )
          .run(
            f1.id,
            tournamentId,
            SIMULATION_ENGINE_VERSION,
            `vipl-2026-match-1-${f1.home_franchise_id}-${f1.away_franchise_id}`
          );
      }

      this.db
        .prepare(
          `INSERT INTO audit_logs (id, tournament_id, actor_user_id, action, entity_type, entity_id, metadata_json, created_at)
           VALUES (?, ?, ?, 'TOURNAMENT_INITIALIZED', 'tournament', ?, ?, ?)`
        )
        .run(
          uid(),
          tournamentId,
          adminId,
          tournamentId,
          JSON.stringify({ franchises: 10, fixtures: 74, players: SEED_PLAYERS.length }),
          now
        );

      this.db.exec("COMMIT");
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }

  // ==================== AUTH & USERS ====================

  getUserById(userId: string): AppUser | null {
    const row = this.db
      .prepare(
        `SELECT u.id, u.email, u.display_name, u.avatar_url, u.role, u.created_at, fo.franchise_id
         FROM users u
         LEFT JOIN franchise_owners fo ON fo.user_id = u.id
         WHERE u.id = ?`
      )
      .get(userId) as
      | {
          id: string;
          email: string;
          display_name: string;
          avatar_url: string | null;
          role: UserRole;
          created_at: string;
          franchise_id: string | null;
        }
      | undefined;
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
      role: row.role,
      franchiseId: row.franchise_id ?? null,
      createdAt: row.created_at,
    };
  }

  authenticateUser(email: string, password: string): AppUser | null {
    const row = this.db
      .prepare(`SELECT id, password_hash FROM users WHERE lower(email) = lower(?)`)
      .get(email.trim()) as { id: string; password_hash: string } | undefined;
    if (!row) return null;
    if (!verifyPassword(password, row.password_hash)) return null;
    return this.getUserById(row.id);
  }

  registerUser(params: {
    email: string;
    password: string;
    displayName: string;
    inviteToken?: string;
  }): AppUser {
    const cleanEmail = params.email.trim().toLowerCase();
    const existing = this.db
      .prepare("SELECT id FROM users WHERE lower(email) = ?")
      .get(cleanEmail);
    if (existing) {
      throw new Error("An account with this email already exists.");
    }

    let assignedRole: UserRole = "SPECTATOR";
    let inviteFranchiseId: string | null = null;
    let inviteId: string | null = null;

    if (params.inviteToken) {
      const inv = this.db
        .prepare(
          `SELECT * FROM invitations WHERE token = ? AND accepted_at IS NULL AND expires_at > ?`
        )
        .get(params.inviteToken, new Date().toISOString()) as
        | { id: string; role: UserRole; franchise_id: string | null }
        | undefined;
      if (!inv) {
        throw new Error("Invalid or expired invitation token.");
      }
      assignedRole = inv.role;
      inviteFranchiseId = inv.franchise_id;
      inviteId = inv.id;
    }

    const userId = uid();
    const now = new Date().toISOString();

    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db
        .prepare(
          `INSERT INTO users (id, email, password_hash, display_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(userId, cleanEmail, hashPassword(params.password), params.displayName.trim(), assignedRole, now);

      if (inviteId) {
        this.db
          .prepare(`UPDATE invitations SET accepted_at = ? WHERE id = ?`)
          .run(now, inviteId);
      }

      if (assignedRole === "FRANCHISE_OWNER" && inviteFranchiseId) {
        this.db
          .prepare(`DELETE FROM franchise_owners WHERE franchise_id = ?`)
          .run(inviteFranchiseId);
        this.db
          .prepare(
            `INSERT INTO franchise_owners (id, tournament_id, franchise_id, user_id, assigned_at) VALUES (?, 'tourn-vipl-2026', ?, ?, ?)`
          )
          .run(uid(), inviteFranchiseId, userId, now);
      }

      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }

    return this.getUserById(userId)!;
  }

  requestPasswordRecovery(email: string): { resetToken: string | null } {
    const row = this.db
      .prepare(`SELECT id FROM users WHERE lower(email) = lower(?)`)
      .get(email.trim()) as { id: string } | undefined;
    if (!row) return { resetToken: null };
    const token = crypto.randomBytes(20).toString("hex");
    const expires = new Date(Date.now() + 3600 * 1000).toISOString();
    this.db
      .prepare(`UPDATE users SET reset_token = ?, reset_expires_at = ? WHERE id = ?`)
      .run(token, expires, row.id);
    return { resetToken: token };
  }

  resetPassword(token: string, newPassword: string): boolean {
    const row = this.db
      .prepare(`SELECT id FROM users WHERE reset_token = ? AND reset_expires_at > ?`)
      .get(token, new Date().toISOString()) as { id: string } | undefined;
    if (!row) return false;
    this.db
      .prepare(
        `UPDATE users SET password_hash = ?, reset_token = NULL, reset_expires_at = NULL WHERE id = ?`
      )
      .run(hashPassword(newPassword), row.id);
    return true;
  }

  listUsers(): AppUser[] {
    const rows = this.db
      .prepare(
        `SELECT u.id, u.email, u.display_name, u.avatar_url, u.role, u.created_at, fo.franchise_id
         FROM users u
         LEFT JOIN franchise_owners fo ON fo.user_id = u.id
         ORDER BY u.role, u.display_name`
      )
      .all() as Array<{
      id: string;
      email: string;
      display_name: string;
      avatar_url: string | null;
      role: UserRole;
      created_at: string;
      franchise_id: string | null;
    }>;

    return rows.map((r) => ({
      id: r.id,
      email: r.email,
      displayName: r.display_name,
      avatarUrl: r.avatar_url,
      role: r.role,
      franchiseId: r.franchise_id ?? null,
      createdAt: r.created_at,
    }));
  }

  // ==================== TOURNAMENT & FRANCHISES ====================

  getTournament(): Tournament {
    const row = this.db
      .prepare(`SELECT * FROM tournaments LIMIT 1`)
      .get() as {
      id: string;
      name: string;
      season_label: string;
      status: Tournament["status"];
      overs_per_innings: number;
      max_overseas_xi: number;
      fixture_schedule_locked: number;
      group_config_json: string;
    };
    return {
      id: row.id,
      name: row.name,
      seasonLabel: row.season_label,
      status: row.status,
      oversPerInnings: row.overs_per_innings,
      maxOverseasXi: row.max_overseas_xi,
      fixtureScheduleLocked: Boolean(row.fixture_schedule_locked),
      groupConfig: JSON.parse(row.group_config_json),
    };
  }

  listVenues(): Venue[] {
    const rows = this.db.prepare(`SELECT * FROM venues ORDER BY name`).all() as Array<{
      id: string;
      name: string;
      city: string;
      country: string;
      capacity: number;
      pitch_pace_rating: number;
      pitch_spin_rating: number;
      pitch_bounce: number;
      boundary_avg_meters: number;
      dew_likelihood: number;
    }>;
    return rows.map((v) => ({
      id: v.id,
      name: v.name,
      city: v.city,
      country: v.country,
      capacity: v.capacity,
      pitchPaceRating: v.pitch_pace_rating,
      pitchSpinRating: v.pitch_spin_rating,
      pitchBounce: v.pitch_bounce,
      boundaryAvgMeters: v.boundary_avg_meters,
      dewLikelihood: v.dew_likelihood,
    }));
  }

  listFranchises(): Franchise[] {
    const rows = this.db
      .prepare(
        `SELECT f.*, v.name as venue_name, v.city as venue_city, fo.user_id as owner_id, u.display_name as owner_name
         FROM franchises f
         LEFT JOIN venues v ON v.id = f.home_venue_id
         LEFT JOIN franchise_owners fo ON fo.franchise_id = f.id
         LEFT JOIN users u ON u.id = fo.user_id
         ORDER BY f.group_name, f.code`
      )
      .all() as Array<{
      id: string;
      tournament_id: string;
      code: string;
      name: string;
      short_name: string;
      primary_color: string;
      secondary_color: string;
      accent_color: string;
      home_venue_id: string;
      venue_name: string;
      venue_city: string;
      tagline: string;
      crest_variant: string;
      group_name: "A" | "B";
      owner_id: string | null;
      owner_name: string | null;
    }>;

    return rows.map((r) => ({
      id: r.id,
      tournamentId: r.tournament_id,
      code: r.code,
      name: r.name,
      shortName: r.short_name,
      primaryColor: r.primary_color,
      secondaryColor: r.secondary_color,
      accentColor: r.accent_color,
      homeVenueId: r.home_venue_id,
      homeVenueName: r.venue_name,
      homeCity: r.venue_city,
      tagline: r.tagline,
      crestVariant: r.crest_variant,
      groupName: r.group_name,
      ownerId: r.owner_id,
      ownerName: r.owner_name,
    }));
  }

  getSquadForFranchise(franchiseId: string): SquadPlayer[] {
    const rows = this.db
      .prepare(
        `SELECT p.*, sp.id as squad_player_id, sp.franchise_id, sp.jersey_number, sp.acquisition_price_cr, sp.is_active
         FROM squad_players sp
         JOIN players p ON p.id = sp.player_id
         WHERE sp.franchise_id = ? AND sp.is_active = 1
         ORDER BY p.batting_rating DESC, p.bowling_rating DESC`
      )
      .all(franchiseId) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      ...this.mapPlayerRow(r),
      squadPlayerId: String(r.squad_player_id),
      franchiseId: String(r.franchise_id),
      jerseyNumber: Number(r.jersey_number),
      acquisitionPriceCr: Number(r.acquisition_price_cr),
      isActive: Boolean(r.is_active),
    }));
  }

  private mapPlayerRow(r: Record<string, unknown>): Player {
    return {
      id: String(r.id),
      fullName: String(r.full_name),
      country: String(r.country),
      nationality: String(r.nationality),
      battingStyle: r.batting_style as Player["battingStyle"],
      bowlingStyle: String(r.bowling_style),
      role: r.role as Player["role"],
      isOverseas: Boolean(r.is_overseas),
      wicketkeepingAbility: Number(r.wicketkeeping_ability),
      battingRating: Number(r.batting_rating),
      bowlingRating: Number(r.bowling_rating),
      fieldingRating: Number(r.fielding_rating),
      powerplaySkill: Number(r.powerplay_skill),
      deathSkill: Number(r.death_skill),
      spinSkill: Number(r.spin_skill),
      paceSkill: Number(r.pace_skill),
      careerPeakNote: String(r.career_peak_note),
      technicalStrengths: JSON.parse(String(r.technical_strengths_json || "[]")),
      technicalWeaknesses: JSON.parse(String(r.technical_weaknesses_json || "[]")),
      verifiedStats: r.verified_stats_json
        ? JSON.parse(String(r.verified_stats_json))
        : null,
      ratingSource: String(r.rating_source),
    };
  }

  // ==================== PLAYING XI & TACTICS ====================

  getPlayingXI(franchiseId: string, fixtureId?: string | null): PlayingXI | null {
    const row = (fixtureId
      ? this.db
          .prepare(
            `SELECT * FROM playing_xis WHERE franchise_id = ? AND fixture_id = ? LIMIT 1`
          )
          .get(franchiseId, fixtureId)
      : null) ??
      this.db
        .prepare(
          `SELECT * FROM playing_xis WHERE franchise_id = ? AND fixture_id IS NULL LIMIT 1`
        )
        .get(franchiseId);

    if (!row) return null;
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id),
      tournamentId: String(r.tournament_id),
      franchiseId: String(r.franchise_id),
      fixtureId: r.fixture_id ? String(r.fixture_id) : null,
      playerIds: JSON.parse(String(r.player_ids_json)),
      captainId: String(r.captain_id),
      wicketkeeperId: String(r.wicketkeeper_id),
      battingOrder: JSON.parse(String(r.batting_order_json)),
      status: r.status as "DRAFT" | "LOCKED",
      lockedAt: r.locked_at ? String(r.locked_at) : null,
      updatedBy: r.updated_by ? String(r.updated_by) : null,
      updatedAt: String(r.updated_at),
    };
  }

  savePlayingXI(params: {
    franchiseId: string;
    fixtureId?: string | null;
    playerIds: string[];
    captainId: string;
    wicketkeeperId: string;
    battingOrder: string[];
    lock: boolean;
    actorUserId: string;
  }): PlayingXI {
    const squad = this.getSquadForFranchise(params.franchiseId);
    const validation = validatePlayingXI({
      squad,
      playerIds: params.playerIds,
      captainId: params.captainId,
      wicketkeeperId: params.wicketkeeperId,
      battingOrder: params.battingOrder,
    });
    if (!validation.valid) {
      throw new Error(validation.errors.join(" "));
    }

    const existing = this.getPlayingXI(params.franchiseId, params.fixtureId ?? null);
    if (existing && existing.status === "LOCKED" && existing.fixtureId === (params.fixtureId ?? null)) {
      // Allow admin or draft reset only if unlocked; check fixture live lock
      if (params.fixtureId) {
        const fx = this.db
          .prepare("SELECT status FROM fixtures WHERE id = ?")
          .get(params.fixtureId) as { status: string } | undefined;
        if (fx && (fx.status === "LIVE" || fx.status === "COMPLETED")) {
          throw new Error("Playing XI is permanently locked once the match is live or completed.");
        }
      }
    }

    const now = new Date().toISOString();
    const status = params.lock ? "LOCKED" : "DRAFT";
    const lockedAt = params.lock ? now : null;
    const id =
      existing && existing.fixtureId === (params.fixtureId ?? null)
        ? existing.id
        : uid();

    this.db
      .prepare(
        `INSERT INTO playing_xis (id, tournament_id, franchise_id, fixture_id, player_ids_json, captain_id, wicketkeeper_id, batting_order_json, status, locked_at, updated_by, updated_at)
         VALUES (?, 'tourn-vipl-2026', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           player_ids_json = excluded.player_ids_json,
           captain_id = excluded.captain_id,
           wicketkeeper_id = excluded.wicketkeeper_id,
           batting_order_json = excluded.batting_order_json,
           status = excluded.status,
           locked_at = excluded.locked_at,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`
      )
      .run(
        id,
        params.franchiseId,
        params.fixtureId ?? null,
        JSON.stringify(params.playerIds),
        params.captainId,
        params.wicketkeeperId,
        JSON.stringify(params.battingOrder),
        status,
        lockedAt,
        params.actorUserId,
        now
      );

    this.recordAudit(
      params.actorUserId,
      params.lock ? "PLAYING_XI_LOCKED" : "PLAYING_XI_SAVED",
      "playing_xi",
      id,
      { franchiseId: params.franchiseId, status }
    );

    return this.getPlayingXI(params.franchiseId, params.fixtureId ?? null)!;
  }

  getTactics(franchiseId: string, fixtureId?: string | null): TeamTactics {
    const row = (fixtureId
      ? this.db
          .prepare(
            `SELECT * FROM tactics WHERE franchise_id = ? AND fixture_id = ? LIMIT 1`
          )
          .get(franchiseId, fixtureId)
      : null) ??
      this.db
        .prepare(
          `SELECT * FROM tactics WHERE franchise_id = ? AND fixture_id IS NULL LIMIT 1`
        )
        .get(franchiseId);

    const r = row as Record<string, unknown>;
    return {
      id: String(r.id),
      tournamentId: String(r.tournament_id),
      franchiseId: String(r.franchise_id),
      fixtureId: r.fixture_id ? String(r.fixture_id) : null,
      powerplayApproach: r.powerplay_approach as TeamTactics["powerplayApproach"],
      middleApproach: r.middle_approach as TeamTactics["middleApproach"],
      deathApproach: r.death_approach as TeamTactics["deathApproach"],
      riskTolerance: Number(r.risk_tolerance),
      preferredMatchups: JSON.parse(String(r.preferred_matchups_json || "{}")),
      newBallPriority: String(r.new_ball_priority),
      spinStrategy: String(r.spin_strategy),
      deathBowlingPriority: String(r.death_bowling_priority),
      bowlingRotation: JSON.parse(String(r.bowling_rotation_json || "[]")),
      fieldingStance: r.fielding_stance as TeamTactics["fieldingStance"],
      isLocked: Boolean(r.is_locked),
      updatedBy: r.updated_by ? String(r.updated_by) : null,
      updatedAt: String(r.updated_at),
    };
  }

  saveTactics(params: {
    franchiseId: string;
    fixtureId?: string | null;
    powerplayApproach: TeamTactics["powerplayApproach"];
    middleApproach: TeamTactics["middleApproach"];
    deathApproach: TeamTactics["deathApproach"];
    riskTolerance: number;
    preferredMatchups: Record<string, string>;
    newBallPriority: string;
    spinStrategy: string;
    deathBowlingPriority: string;
    bowlingRotation: string[];
    fieldingStance: TeamTactics["fieldingStance"];
    isLocked: boolean;
    actorUserId: string;
  }): TeamTactics {
    const existing = this.getTactics(params.franchiseId, params.fixtureId ?? null);
    if (existing.isLocked && existing.fixtureId === (params.fixtureId ?? null) && params.fixtureId) {
      const fx = this.db
        .prepare("SELECT status FROM fixtures WHERE id = ?")
        .get(params.fixtureId) as { status: string } | undefined;
      if (fx && (fx.status === "LIVE" || fx.status === "COMPLETED")) {
        throw new Error("Tactics are locked for a live or completed match.");
      }
    }

    const id =
      existing.fixtureId === (params.fixtureId ?? null) ? existing.id : uid();
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO tactics (
          id, tournament_id, franchise_id, fixture_id,
          powerplay_approach, middle_approach, death_approach, risk_tolerance,
          preferred_matchups_json, new_ball_priority, spin_strategy, death_bowling_priority,
          bowling_rotation_json, fielding_stance, is_locked, updated_by, updated_at
        ) VALUES (?, 'tourn-vipl-2026', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          powerplay_approach = excluded.powerplay_approach,
          middle_approach = excluded.middle_approach,
          death_approach = excluded.death_approach,
          risk_tolerance = excluded.risk_tolerance,
          preferred_matchups_json = excluded.preferred_matchups_json,
          new_ball_priority = excluded.new_ball_priority,
          spin_strategy = excluded.spin_strategy,
          death_bowling_priority = excluded.death_bowling_priority,
          bowling_rotation_json = excluded.bowling_rotation_json,
          fielding_stance = excluded.fielding_stance,
          is_locked = excluded.is_locked,
          updated_by = excluded.updated_by,
          updated_at = excluded.updated_at`
      )
      .run(
        id,
        params.franchiseId,
        params.fixtureId ?? null,
        params.powerplayApproach,
        params.middleApproach,
        params.deathApproach,
        params.riskTolerance,
        JSON.stringify(params.preferredMatchups),
        params.newBallPriority,
        params.spinStrategy,
        params.deathBowlingPriority,
        JSON.stringify(params.bowlingRotation),
        params.fieldingStance,
        params.isLocked ? 1 : 0,
        params.actorUserId,
        now
      );

    this.recordAudit(
      params.actorUserId,
      params.isLocked ? "TACTICS_LOCKED" : "TACTICS_UPDATED",
      "tactics",
      id,
      { franchiseId: params.franchiseId }
    );

    return this.getTactics(params.franchiseId, params.fixtureId ?? null);
  }

  // ==================== FIXTURES & SCHEDULING ====================

  listFixtures(): Array<
    Fixture & {
      homeCode: string | null;
      homeName: string | null;
      homeColor: string | null;
      awayCode: string | null;
      awayName: string | null;
      awayColor: string | null;
      venueName: string | null;
      venueCity: string | null;
      hostName: string | null;
    }
  > {
    const rows = this.db
      .prepare(
        `SELECT fx.*,
          hf.code as home_code, hf.name as home_name, hf.primary_color as home_color,
          af.code as away_code, af.name as away_name, af.primary_color as away_color,
          v.name as venue_name, v.city as venue_city,
          u.display_name as host_name,
          m.id as match_id,
          mr.margin_text as result_summary
         FROM fixtures fx
         LEFT JOIN franchises hf ON hf.id = fx.home_franchise_id
         LEFT JOIN franchises af ON af.id = fx.away_franchise_id
         LEFT JOIN venues v ON v.id = fx.venue_id
         LEFT JOIN users u ON u.id = fx.host_user_id
         LEFT JOIN matches m ON m.fixture_id = fx.id
         LEFT JOIN match_results mr ON mr.match_id = m.id
         ORDER BY fx.match_number ASC`
      )
      .all() as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      tournamentId: String(r.tournament_id),
      matchNumber: Number(r.match_number),
      stage: r.stage as MatchStage,
      homeFranchiseId: r.home_franchise_id ? String(r.home_franchise_id) : null,
      awayFranchiseId: r.away_franchise_id ? String(r.away_franchise_id) : null,
      venueId: r.venue_id ? String(r.venue_id) : null,
      hostUserId: r.host_user_id ? String(r.host_user_id) : null,
      scheduledAt: r.scheduled_at ? String(r.scheduled_at) : null,
      proposedAt: r.proposed_at ? String(r.proposed_at) : null,
      proposedBy: r.proposed_by ? String(r.proposed_by) : null,
      homeConfirmed: Boolean(r.home_confirmed),
      awayConfirmed: Boolean(r.away_confirmed),
      status: r.status as MatchStatus,
      matchId: r.match_id ? String(r.match_id) : null,
      resultSummary: r.result_summary ? String(r.result_summary) : null,
      homeCode: r.home_code ? String(r.home_code) : null,
      homeName: r.home_name ? String(r.home_name) : null,
      homeColor: r.home_color ? String(r.home_color) : null,
      awayCode: r.away_code ? String(r.away_code) : null,
      awayName: r.away_name ? String(r.away_name) : null,
      awayColor: r.away_color ? String(r.away_color) : null,
      venueName: r.venue_name ? String(r.venue_name) : null,
      venueCity: r.venue_city ? String(r.venue_city) : null,
      hostName: r.host_name ? String(r.host_name) : null,
    }));
  }

  updateFixtureScheduling(params: {
    fixtureId: string;
    actor: AppUser;
    action: "PROPOSE" | "CONFIRM" | "ADMIN_ASSIGN";
    scheduledAt?: string | null;
    hostUserId?: string | null;
    venueId?: string | null;
  }) {
    const fx = this.db
      .prepare(`SELECT * FROM fixtures WHERE id = ?`)
      .get(params.fixtureId) as Record<string, unknown> | undefined;
    if (!fx) throw new Error("Fixture not found.");

    const isAdmin = params.actor.role === "ADMIN";
    const isHomeOwner =
      params.actor.franchiseId && params.actor.franchiseId === fx.home_franchise_id;
    const isAwayOwner =
      params.actor.franchiseId && params.actor.franchiseId === fx.away_franchise_id;

    if (!isAdmin && !isHomeOwner && !isAwayOwner) {
      throw new Error("Only participating franchise owners or an Admin may schedule this fixture.");
    }

    if (params.action === "ADMIN_ASSIGN") {
      if (!isAdmin) throw new Error("Only Admin can override host or venue assignment.");
      this.db
        .prepare(
          `UPDATE fixtures
           SET scheduled_at = COALESCE(?, scheduled_at),
               host_user_id = COALESCE(?, host_user_id),
               venue_id = COALESCE(?, venue_id),
               status = CASE WHEN COALESCE(?, scheduled_at) IS NOT NULL AND status IN ('UNSCHEDULED','PROPOSED') THEN 'SCHEDULED' ELSE status END,
               home_confirmed = CASE WHEN COALESCE(?, scheduled_at) IS NOT NULL THEN 1 ELSE home_confirmed END,
               away_confirmed = CASE WHEN COALESCE(?, scheduled_at) IS NOT NULL THEN 1 ELSE away_confirmed END
           WHERE id = ?`
        )
        .run(
          params.scheduledAt ?? null,
          params.hostUserId ?? null,
          params.venueId ?? null,
          params.scheduledAt ?? null,
          params.scheduledAt ?? null,
          params.scheduledAt ?? null,
          params.fixtureId
        );
    } else if (params.action === "PROPOSE") {
      if (!params.scheduledAt) throw new Error("Proposed date/time is required.");
      this.db
        .prepare(
          `UPDATE fixtures
           SET proposed_at = ?, proposed_by = ?,
               home_confirmed = ?, away_confirmed = ?,
               status = 'PROPOSED'
           WHERE id = ?`
        )
        .run(
          params.scheduledAt,
          params.actor.id,
          isHomeOwner ? 1 : 0,
          isAwayOwner ? 1 : 0,
          params.fixtureId
        );
    } else if (params.action === "CONFIRM") {
      const homeConfirmed = Boolean(fx.home_confirmed) || Boolean(isHomeOwner) || isAdmin;
      const awayConfirmed = Boolean(fx.away_confirmed) || Boolean(isAwayOwner) || isAdmin;
      const both = homeConfirmed && awayConfirmed;
      const confirmedTime = String(fx.proposed_at || params.scheduledAt || new Date().toISOString());
      this.db
        .prepare(
          `UPDATE fixtures
           SET home_confirmed = ?, away_confirmed = ?,
               scheduled_at = CASE WHEN ? = 1 THEN ? ELSE scheduled_at END,
               host_user_id = COALESCE(host_user_id, 'user-host'),
               status = CASE WHEN ? = 1 THEN 'SCHEDULED' ELSE 'PROPOSED' END
           WHERE id = ?`
        )
        .run(
          homeConfirmed ? 1 : 0,
          awayConfirmed ? 1 : 0,
          both ? 1 : 0,
          confirmedTime,
          both ? 1 : 0,
          params.fixtureId
        );
    }

    this.recordAudit(params.actor.id, "FIXTURE_SCHEDULE_UPDATED", "fixture", params.fixtureId, {
      action: params.action,
      scheduledAt: params.scheduledAt,
    });
  }

  // ==================== LIVE MATCH & AUTHORITATIVE SIMULATION ====================

  getOrCreateMatchForFixture(fixtureIdOrMatchId: string): string {
    const byMatch = this.db
      .prepare(`SELECT id FROM matches WHERE id = ?`)
      .get(fixtureIdOrMatchId) as { id: string } | undefined;
    if (byMatch) return byMatch.id;

    const byFixture = this.db
      .prepare(`SELECT id FROM matches WHERE fixture_id = ?`)
      .get(fixtureIdOrMatchId) as { id: string } | undefined;
    if (byFixture) return byFixture.id;

    const fx = this.db
      .prepare(`SELECT * FROM fixtures WHERE id = ?`)
      .get(fixtureIdOrMatchId) as Record<string, unknown> | undefined;
    if (!fx) {
      throw new Error("Match or fixture not found.");
    }
    if (!fx.home_franchise_id || !fx.away_franchise_id) {
      throw new Error("Playoff teams have not yet been determined for this fixture.");
    }

    const matchId = `match-${fx.match_number}`;
    const seed = `vipl-2026-m${fx.match_number}-${fx.home_franchise_id}-${fx.away_franchise_id}`;
    this.db
      .prepare(
        `INSERT OR IGNORE INTO matches (id, fixture_id, tournament_id, engine_version, seed, status, version, current_innings, weather_condition, dew_factor)
         VALUES (?, ?, ?, ?, ?, ?, 1, 1, 'CLEAR', 0.40)`
      )
      .run(
        matchId,
        String(fx.id),
        String(fx.tournament_id),
        SIMULATION_ENGINE_VERSION,
        seed,
        String(fx.status)
      );

    return matchId;
  }

  getMatchSnapshot(matchIdOrFixtureId: string): MatchStateSnapshot {
    const matchId = this.getOrCreateMatchForFixture(matchIdOrFixtureId);
    const m = this.db
      .prepare(`SELECT * FROM matches WHERE id = ?`)
      .get(matchId) as Record<string, unknown>;

    const fxRow = this.db
      .prepare(`SELECT * FROM fixtures WHERE id = ?`)
      .get(String(m.fixture_id)) as Record<string, unknown>;

    const franchises = this.listFranchises();
    const homeFranchise = franchises.find((f) => f.id === String(fxRow.home_franchise_id))!;
    const awayFranchise = franchises.find((f) => f.id === String(fxRow.away_franchise_id))!;
    const venues = this.listVenues();
    const venue =
      venues.find((v) => v.id === String(fxRow.venue_id)) ??
      venues.find((v) => v.id === homeFranchise.homeVenueId)!;

    const hostUser = fxRow.host_user_id
      ? (this.db
          .prepare(`SELECT id, display_name FROM users WHERE id = ?`)
          .get(String(fxRow.host_user_id)) as { id: string; display_name: string } | undefined)
      : undefined;

    // Load all squad players for both teams
    const allPlayers = [
      ...this.getSquadForFranchise(homeFranchise.id),
      ...this.getSquadForFranchise(awayFranchise.id),
    ];
    const playersById: Record<string, Player> = {};
    for (const p of allPlayers) playersById[p.id] = p;

    const inningsRows = this.db
      .prepare(`SELECT * FROM innings WHERE match_id = ? ORDER BY innings_number ASC`)
      .all(matchId) as Array<Record<string, unknown>>;

    const innings: InningsState[] = inningsRows.map((ir) => {
      const innId = String(ir.id);
      const battersRows = this.db
        .prepare(
          `SELECT bi.*, p.full_name FROM batter_innings bi JOIN players p ON p.id = bi.player_id WHERE bi.innings_id = ? ORDER BY bi.batting_position ASC`
        )
        .all(innId) as Array<Record<string, unknown>>;

      const bowlersRows = this.db
        .prepare(
          `SELECT bf.*, p.full_name FROM bowling_figures bf JOIN players p ON p.id = bf.player_id WHERE bf.innings_id = ?`
        )
        .all(innId) as Array<Record<string, unknown>>;

      const partRows = this.db
        .prepare(`SELECT * FROM partnerships WHERE innings_id = ? ORDER BY wicket_number ASC`)
        .all(innId) as Array<Record<string, unknown>>;

      const fowRows = this.db
        .prepare(
          `SELECT fw.*, p.full_name FROM fall_of_wickets fw JOIN players p ON p.id = fw.dismissed_player_id WHERE fw.innings_id = ? ORDER BY fw.wicket_number ASC`
        )
        .all(innId) as Array<Record<string, unknown>>;

      const delRows = this.db
        .prepare(
          `SELECT * FROM deliveries WHERE innings_id = ? ORDER BY sequence_number ASC`
        )
        .all(innId) as Array<Record<string, unknown>>;

      const batters: BatterInnings[] = battersRows.map((b) => ({
        id: String(b.id),
        playerId: String(b.player_id),
        playerName: String(b.full_name),
        battingPosition: Number(b.batting_position),
        runs: Number(b.runs),
        ballsFaced: Number(b.balls_faced),
        fours: Number(b.fours),
        sixes: Number(b.sixes),
        isOut: Boolean(b.is_out),
        dismissalText: b.dismissal_text ? String(b.dismissal_text) : null,
        bowlerId: b.bowler_id ? String(b.bowler_id) : null,
        fielderId: b.fielder_id ? String(b.fielder_id) : null,
      }));

      const bowlers: BowlingFigure[] = bowlersRows.map((bw) => ({
        id: String(bw.id),
        playerId: String(bw.player_id),
        playerName: String(bw.full_name),
        legalBalls: Number(bw.legal_balls),
        maidens: Number(bw.maidens),
        runsConceded: Number(bw.runs_conceded),
        wickets: Number(bw.wickets),
        wides: Number(bw.wides),
        noballs: Number(bw.noballs),
        dotBalls: Number(bw.dot_balls),
      }));

      const partnerships: Partnership[] = partRows.map((pt) => ({
        id: String(pt.id),
        wicketNumber: Number(pt.wicket_number),
        batter1Id: String(pt.batter1_id),
        batter1Name: playersById[String(pt.batter1_id)]?.fullName ?? "Batter 1",
        batter2Id: String(pt.batter2_id),
        batter2Name: playersById[String(pt.batter2_id)]?.fullName ?? "Batter 2",
        runs: Number(pt.runs),
        balls: Number(pt.balls),
        isActive: Boolean(pt.is_active),
      }));

      const fallOfWickets: FallOfWicket[] = fowRows.map((fw) => ({
        id: String(fw.id),
        wicketNumber: Number(fw.wicket_number),
        scoreAtFall: Number(fw.score_at_fall),
        overAtFall: String(fw.over_at_fall),
        dismissedPlayerId: String(fw.dismissed_player_id),
        dismissedPlayerName: String(fw.full_name),
      }));

      const deliveries: DeliveryRecord[] = delRows.map((d) => ({
        id: String(d.id),
        matchId: String(d.match_id),
        inningsId: String(d.innings_id),
        sequenceNumber: Number(d.sequence_number),
        overNumber: Number(d.over_number),
        ballInOver: Number(d.ball_in_over),
        isLegalDelivery: Boolean(d.is_legal_delivery),
        strikerId: String(d.striker_id),
        nonStrikerId: String(d.non_striker_id),
        bowlerId: String(d.bowler_id),
        runsBatter: Number(d.runs_batter),
        runsExtras: Number(d.runs_extras),
        extraType: d.extra_type ? (String(d.extra_type) as DeliveryRecord["extraType"]) : null,
        isBoundaryFour: Boolean(d.is_boundary_four),
        isBoundarySix: Boolean(d.is_boundary_six),
        isWicket: Boolean(d.is_wicket),
        wicketType: d.wicket_type ? (String(d.wicket_type) as DeliveryRecord["wicketType"]) : null,
        dismissedPlayerId: d.dismissed_player_id ? String(d.dismissed_player_id) : null,
        fielderId: d.fielder_id ? String(d.fielder_id) : null,
        commentary: String(d.commentary),
        idempotencyKey: String(d.idempotency_key),
        createdAt: String(d.created_at),
      }));

      return {
        id: innId,
        matchId: String(ir.match_id),
        inningsNumber: Number(ir.innings_number) as 1 | 2,
        battingFranchiseId: String(ir.batting_franchise_id),
        bowlingFranchiseId: String(ir.bowling_franchise_id),
        totalRuns: Number(ir.total_runs),
        wickets: Number(ir.wickets),
        legalBalls: Number(ir.legal_balls),
        extrasWides: Number(ir.extras_wides),
        extrasNoballs: Number(ir.extras_noballs),
        extrasByes: Number(ir.extras_byes),
        extrasLegbyes: Number(ir.extras_legbyes),
        targetRuns: ir.target_runs !== null ? Number(ir.target_runs) : null,
        strikerId: ir.striker_id ? String(ir.striker_id) : null,
        nonStrikerId: ir.non_striker_id ? String(ir.non_striker_id) : null,
        currentBowlerId: ir.current_bowler_id ? String(ir.current_bowler_id) : null,
        freeHitNext: Boolean(ir.free_hit_next),
        isCompleted: Boolean(ir.is_completed),
        batters,
        bowlers,
        partnerships,
        fallOfWickets,
        deliveries,
      };
    });

    const resultRow = this.db
      .prepare(`SELECT * FROM match_results WHERE match_id = ?`)
      .get(matchId) as Record<string, unknown> | undefined;

    const result: MatchResult | null = resultRow
      ? {
          id: String(resultRow.id),
          matchId: String(resultRow.match_id),
          winnerFranchiseId: resultRow.winner_franchise_id
            ? String(resultRow.winner_franchise_id)
            : null,
          loserFranchiseId: resultRow.loser_franchise_id
            ? String(resultRow.loser_franchise_id)
            : null,
          isTie: Boolean(resultRow.is_tie),
          isNoResult: Boolean(resultRow.is_no_result),
          marginText: String(resultRow.margin_text),
          playerOfMatchId: resultRow.player_of_match_id
            ? String(resultRow.player_of_match_id)
            : null,
          playerOfMatchName: resultRow.player_of_match_id
            ? playersById[String(resultRow.player_of_match_id)]?.fullName ?? null
            : null,
        }
      : null;

    return {
      match: {
        id: String(m.id),
        fixtureId: String(m.fixture_id),
        tournamentId: String(m.tournament_id),
        matchNumber: Number(fxRow.match_number),
        stage: fxRow.stage as MatchStage,
        engineVersion: String(m.engine_version),
        status: m.status as MatchStatus,
        version: Number(m.version),
        tossWinnerFranchiseId: m.toss_winner_franchise_id
          ? String(m.toss_winner_franchise_id)
          : null,
        tossDecision: m.toss_decision
          ? (String(m.toss_decision) as "BAT" | "BOWL")
          : null,
        currentInnings: Number(m.current_innings) as 1 | 2,
        weatherCondition: String(m.weather_condition),
        dewFactor: Number(m.dew_factor),
        startedAt: m.started_at ? String(m.started_at) : null,
        completedAt: m.completed_at ? String(m.completed_at) : null,
      },
      fixture: {
        id: String(fxRow.id),
        tournamentId: String(fxRow.tournament_id),
        matchNumber: Number(fxRow.match_number),
        stage: fxRow.stage as MatchStage,
        homeFranchiseId: String(fxRow.home_franchise_id),
        awayFranchiseId: String(fxRow.away_franchise_id),
        venueId: String(fxRow.venue_id),
        hostUserId: fxRow.host_user_id ? String(fxRow.host_user_id) : null,
        scheduledAt: fxRow.scheduled_at ? String(fxRow.scheduled_at) : null,
        proposedAt: fxRow.proposed_at ? String(fxRow.proposed_at) : null,
        proposedBy: fxRow.proposed_by ? String(fxRow.proposed_by) : null,
        homeConfirmed: Boolean(fxRow.home_confirmed),
        awayConfirmed: Boolean(fxRow.away_confirmed),
        status: fxRow.status as MatchStatus,
      },
      venue,
      homeFranchise,
      awayFranchise,
      innings,
      result,
      playersById,
      hostUser: hostUser
        ? { id: hostUser.id, displayName: hostUser.display_name }
        : null,
    };
  }

  private assertHostOrAdmin(actor: AppUser, fixtureHostUserId: string | null) {
    if (actor.role === "ADMIN") return;
    if (actor.role === "MATCH_HOST") {
      if (!fixtureHostUserId || fixtureHostUserId === actor.id) return;
    }
    throw new Error("Only the authorized Match Host or Admin may control match progression.");
  }

  private getOrderedXIPlayers(franchiseId: string, fixtureId: string): {
    xi: Player[];
    keeperId: string | null;
  } {
    const xiRecord = this.getPlayingXI(franchiseId, fixtureId);
    const squad = this.getSquadForFranchise(franchiseId);
    const map = new Map(squad.map((p) => [p.id, p]));
    if (!xiRecord) {
      return {
        xi: squad.slice(0, 11),
        keeperId: squad.find((p) => p.role === "WICKET_KEEPER")?.id ?? null,
      };
    }
    const ordered = xiRecord.battingOrder
      .map((id) => map.get(id))
      .filter((p): p is SquadPlayer => Boolean(p));
    return {
      xi: ordered.length === 11 ? ordered : squad.slice(0, 11),
      keeperId: xiRecord.wicketkeeperId,
    };
  }

  transitionMatchLifecycle(params: {
    matchId: string;
    actor: AppUser;
    action: "START" | "PAUSE" | "RESUME" | "INNINGS_BREAK" | "START_SECOND_INNINGS" | "END";
    expectedVersion?: number;
  }): MatchStateSnapshot {
    const snap = this.getMatchSnapshot(params.matchId);
    this.assertHostOrAdmin(params.actor, snap.fixture.hostUserId);

    if (
      params.expectedVersion !== undefined &&
      snap.match.version !== params.expectedVersion
    ) {
      throw new Error("CONCURRENCY_CONFLICT: Match state updated by another request.");
    }

    const now = new Date().toISOString();
    const nextVersion = snap.match.version + 1;

    this.db.exec("BEGIN IMMEDIATE");
    try {
      if (params.action === "START") {
        if (snap.match.status !== "SCHEDULED" && snap.match.status !== "PRE_MATCH") {
          throw new Error(`Cannot start match from status ${snap.match.status}.`);
        }
        // Deterministic toss from match seed
        const tossHash = crypto
          .createHash("sha256")
          .update(`toss:${snap.match.id}:${snap.fixture.id}`)
          .digest()[0];
        const tossWinner =
          tossHash % 2 === 0 ? snap.homeFranchise.id : snap.awayFranchise.id;
        const tossDecision: "BAT" | "BOWL" =
          snap.venue.dewLikelihood > 0.55 ? "BOWL" : tossHash % 3 === 0 ? "BOWL" : "BAT";

        const battingFirstId =
          tossDecision === "BAT"
            ? tossWinner
            : tossWinner === snap.homeFranchise.id
            ? snap.awayFranchise.id
            : snap.homeFranchise.id;
        const bowlingFirstId =
          battingFirstId === snap.homeFranchise.id
            ? snap.awayFranchise.id
            : snap.homeFranchise.id;

        const { xi: batXI } = this.getOrderedXIPlayers(battingFirstId, snap.fixture.id);
        const { xi: bowlXI } = this.getOrderedXIPlayers(bowlingFirstId, snap.fixture.id);
        const openingBowler =
          bowlXI.find((p) => p.role === "BOWLER") ??
          bowlXI.find((p) => p.role === "ALL_ROUNDER") ??
          bowlXI[0];

        const inn1Id = `${snap.match.id}-inn-1`;
        this.db
          .prepare(
            `INSERT OR IGNORE INTO innings (
              id, match_id, innings_number, batting_franchise_id, bowling_franchise_id,
              striker_id, non_striker_id, current_bowler_id
            ) VALUES (?, ?, 1, ?, ?, ?, ?, ?)`
          )
          .run(
            inn1Id,
            snap.match.id,
            battingFirstId,
            bowlingFirstId,
            batXI[0].id,
            batXI[1].id,
            openingBowler.id
          );

        this.db
          .prepare(
            `UPDATE matches
             SET status = 'LIVE', version = ?, toss_winner_franchise_id = ?, toss_decision = ?, current_innings = 1, started_at = ?
             WHERE id = ?`
          )
          .run(nextVersion, tossWinner, tossDecision, now, snap.match.id);

        this.db
          .prepare(`UPDATE fixtures SET status = 'LIVE' WHERE id = ?`)
          .run(snap.fixture.id);
      } else if (params.action === "PAUSE") {
        if (snap.match.status !== "LIVE") {
          throw new Error("Only a live match can be paused.");
        }
        this.db
          .prepare(`UPDATE matches SET status = 'PAUSED', version = ? WHERE id = ?`)
          .run(nextVersion, snap.match.id);
        this.db
          .prepare(`UPDATE fixtures SET status = 'PAUSED' WHERE id = ?`)
          .run(snap.fixture.id);
      } else if (params.action === "RESUME") {
        if (snap.match.status !== "PAUSED") {
          throw new Error("Only a paused match can be resumed.");
        }
        this.db
          .prepare(`UPDATE matches SET status = 'LIVE', version = ? WHERE id = ?`)
          .run(nextVersion, snap.match.id);
        this.db
          .prepare(`UPDATE fixtures SET status = 'LIVE' WHERE id = ?`)
          .run(snap.fixture.id);
      } else if (params.action === "INNINGS_BREAK") {
        this.db
          .prepare(`UPDATE matches SET status = 'INNINGS_BREAK', version = ? WHERE id = ?`)
          .run(nextVersion, snap.match.id);
      } else if (params.action === "START_SECOND_INNINGS") {
        const inn1 = snap.innings.find((i) => i.inningsNumber === 1);
        if (!inn1 || !inn1.isCompleted) {
          throw new Error("First innings must be completed before starting the second innings.");
        }
        const inn2Exists = snap.innings.some((i) => i.inningsNumber === 2);
        if (!inn2Exists) {
          const battingSecondId = inn1.bowlingFranchiseId;
          const bowlingSecondId = inn1.battingFranchiseId;
          const { xi: batXI } = this.getOrderedXIPlayers(battingSecondId, snap.fixture.id);
          const { xi: bowlXI } = this.getOrderedXIPlayers(bowlingSecondId, snap.fixture.id);
          const openingBowler =
            bowlXI.find((p) => p.role === "BOWLER") ??
            bowlXI.find((p) => p.role === "ALL_ROUNDER") ??
            bowlXI[0];

          this.db
            .prepare(
              `INSERT INTO innings (
                id, match_id, innings_number, batting_franchise_id, bowling_franchise_id,
                target_runs, striker_id, non_striker_id, current_bowler_id
              ) VALUES (?, ?, 2, ?, ?, ?, ?, ?, ?)`
            )
            .run(
              `${snap.match.id}-inn-2`,
              snap.match.id,
              battingSecondId,
              bowlingSecondId,
              inn1.totalRuns + 1,
              batXI[0].id,
              batXI[1].id,
              openingBowler.id
            );
        }
        this.db
          .prepare(
            `UPDATE matches SET status = 'LIVE', current_innings = 2, version = ? WHERE id = ?`
          )
          .run(nextVersion, snap.match.id);
        this.db
          .prepare(`UPDATE fixtures SET status = 'LIVE' WHERE id = ?`)
          .run(snap.fixture.id);
      } else if (params.action === "END") {
        this.finalizeMatchTx(snap.match.id, nextVersion, now);
      }

      this.recordAudit(params.actor.id, `MATCH_${params.action}`, "match", snap.match.id, {
        version: nextVersion,
      });

      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }

    const updated = this.getMatchSnapshot(snap.match.id);
    matchPubSub.emitMatchUpdate(updated);
    return updated;
  }

  advanceMatchDelivery(params: {
    matchId: string;
    actor: AppUser;
    idempotencyKey: string;
    expectedVersion?: number;
  }): { snapshot: MatchStateSnapshot; delivery: DeliveryRecord; deduplicated: boolean } {
    const matchId = this.getOrCreateMatchForFixture(params.matchId);

    // Idempotency check before version guard
    const existingDel = this.db
      .prepare(`SELECT id FROM deliveries WHERE match_id = ? AND idempotency_key = ?`)
      .get(matchId, params.idempotencyKey) as { id: string } | undefined;
    if (existingDel) {
      const current = this.getMatchSnapshot(matchId);
      const last =
        current.innings
          .flatMap((i) => i.deliveries)
          .find((d) => d.id === existingDel.id) ??
        current.innings.flatMap((i) => i.deliveries).slice(-1)[0];
      return { snapshot: current, delivery: last, deduplicated: true };
    }

    const snap = this.getMatchSnapshot(matchId);
    this.assertHostOrAdmin(params.actor, snap.fixture.hostUserId);

    if (
      params.expectedVersion !== undefined &&
      snap.match.version !== params.expectedVersion
    ) {
      throw new Error("CONCURRENCY_CONFLICT: Refresh match state before advancing.");
    }

    if (snap.match.status !== "LIVE") {
      throw new Error(`Match must be LIVE to advance a delivery (currently ${snap.match.status}).`);
    }

    const activeInnings = snap.innings.find(
      (i) => i.inningsNumber === snap.match.currentInnings
    );
    if (!activeInnings || activeInnings.isCompleted) {
      throw new Error("Current innings is already completed.");
    }

    const { xi: battingXI } = this.getOrderedXIPlayers(
      activeInnings.battingFranchiseId,
      snap.fixture.id
    );
    const { xi: bowlingXI, keeperId } = this.getOrderedXIPlayers(
      activeInnings.bowlingFranchiseId,
      snap.fixture.id
    );
    const battingTactics = this.getTactics(
      activeInnings.battingFranchiseId,
      snap.fixture.id
    );
    const bowlingTactics = this.getTactics(
      activeInnings.bowlingFranchiseId,
      snap.fixture.id
    );

    const tournament = this.getTournament();
    const matchRow = this.db
      .prepare(`SELECT seed FROM matches WHERE id = ?`)
      .get(matchId) as { seed: string };

    const resolved = resolveNextDelivery({
      matchId,
      matchSeed: matchRow.seed,
      oversPerInnings: tournament.oversPerInnings,
      venue: snap.venue,
      dewFactor: snap.match.dewFactor,
      innings: activeInnings,
      battingXI,
      bowlingXI,
      battingTactics,
      bowlingTactics,
      bowlingWicketkeeperId: keeperId,
      idempotencyKey: params.idempotencyKey,
    });

    const nextVersion = snap.match.version + 1;
    const now = new Date().toISOString();

    this.db.exec("BEGIN IMMEDIATE");
    try {
      const d = resolved.delivery;
      const u = resolved.updatedInnings;

      this.db
        .prepare(
          `INSERT INTO deliveries (
            id, match_id, innings_id, sequence_number, over_number, ball_in_over, is_legal_delivery,
            striker_id, non_striker_id, bowler_id, runs_batter, runs_extras, extra_type,
            is_boundary_four, is_boundary_six, is_wicket, wicket_type, dismissed_player_id, fielder_id,
            commentary, idempotency_key, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          d.id,
          d.matchId,
          d.inningsId,
          d.sequenceNumber,
          d.overNumber,
          d.ballInOver,
          d.isLegalDelivery ? 1 : 0,
          d.strikerId,
          d.nonStrikerId,
          d.bowlerId,
          d.runsBatter,
          d.runsExtras,
          d.extraType,
          d.isBoundaryFour ? 1 : 0,
          d.isBoundarySix ? 1 : 0,
          d.isWicket ? 1 : 0,
          d.wicketType,
          d.dismissedPlayerId,
          d.fielderId,
          d.commentary,
          d.idempotencyKey,
          d.createdAt
        );

      this.db
        .prepare(
          `UPDATE innings
           SET total_runs = ?, wickets = ?, legal_balls = ?,
               extras_wides = ?, extras_noballs = ?, extras_byes = ?, extras_legbyes = ?,
               striker_id = ?, non_striker_id = ?, current_bowler_id = ?,
               free_hit_next = ?, is_completed = ?
           WHERE id = ?`
        )
        .run(
          u.totalRuns,
          u.wickets,
          u.legalBalls,
          u.extrasWides,
          u.extrasNoballs,
          u.extrasByes,
          u.extrasLegbyes,
          u.strikerId,
          u.nonStrikerId,
          u.currentBowlerId,
          u.freeHitNext ? 1 : 0,
          u.isCompleted ? 1 : 0,
          u.id
        );

      for (const b of u.batters) {
        this.db
          .prepare(
            `INSERT INTO batter_innings (id, match_id, innings_id, player_id, batting_position, runs, balls_faced, fours, sixes, is_out, dismissal_text, bowler_id, fielder_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(innings_id, player_id) DO UPDATE SET
               runs = excluded.runs, balls_faced = excluded.balls_faced, fours = excluded.fours,
               sixes = excluded.sixes, is_out = excluded.is_out, dismissal_text = excluded.dismissal_text,
               bowler_id = excluded.bowler_id, fielder_id = excluded.fielder_id`
          )
          .run(
            b.id,
            matchId,
            u.id,
            b.playerId,
            b.battingPosition,
            b.runs,
            b.ballsFaced,
            b.fours,
            b.sixes,
            b.isOut ? 1 : 0,
            b.dismissalText,
            b.bowlerId,
            b.fielderId
          );
      }

      for (const bw of u.bowlers) {
        this.db
          .prepare(
            `INSERT INTO bowling_figures (id, match_id, innings_id, player_id, legal_balls, maidens, runs_conceded, wickets, wides, noballs, dot_balls)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(innings_id, player_id) DO UPDATE SET
               legal_balls = excluded.legal_balls, maidens = excluded.maidens, runs_conceded = excluded.runs_conceded,
               wickets = excluded.wickets, wides = excluded.wides, noballs = excluded.noballs, dot_balls = excluded.dot_balls`
          )
          .run(
            bw.id,
            matchId,
            u.id,
            bw.playerId,
            bw.legalBalls,
            bw.maidens,
            bw.runsConceded,
            bw.wickets,
            bw.wides,
            bw.noballs,
            bw.dotBalls
          );
      }

      for (const pt of u.partnerships) {
        this.db
          .prepare(
            `INSERT INTO partnerships (id, match_id, innings_id, wicket_number, batter1_id, batter2_id, runs, balls, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(innings_id, wicket_number) DO UPDATE SET
               runs = excluded.runs, balls = excluded.balls, is_active = excluded.is_active`
          )
          .run(
            pt.id,
            matchId,
            u.id,
            pt.wicketNumber,
            pt.batter1Id,
            pt.batter2Id,
            pt.runs,
            pt.balls,
            pt.isActive ? 1 : 0
          );
      }

      for (const fw of u.fallOfWickets) {
        this.db
          .prepare(
            `INSERT OR IGNORE INTO fall_of_wickets (id, match_id, innings_id, wicket_number, score_at_fall, over_at_fall, dismissed_player_id)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            fw.id,
            matchId,
            u.id,
            fw.wicketNumber,
            fw.scoreAtFall,
            fw.overAtFall,
            fw.dismissedPlayerId
          );
      }

      if (resolved.inningsCompletedNow) {
        if (u.inningsNumber === 1) {
          this.db
            .prepare(`UPDATE matches SET status = 'INNINGS_BREAK', version = ? WHERE id = ?`)
            .run(nextVersion, matchId);
          this.db
            .prepare(`UPDATE fixtures SET status = 'INNINGS_BREAK' WHERE id = ?`)
            .run(snap.fixture.id);
        } else {
          this.finalizeMatchTx(matchId, nextVersion, now);
        }
      } else {
        this.db
          .prepare(`UPDATE matches SET version = ? WHERE id = ?`)
          .run(nextVersion, matchId);
      }

      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }

    const updatedSnap = this.getMatchSnapshot(matchId);
    matchPubSub.emitMatchUpdate(updatedSnap);
    return { snapshot: updatedSnap, delivery: resolved.delivery, deduplicated: false };
  }

  private finalizeMatchTx(matchId: string, nextVersion: number, now: string) {
    const snap = this.getMatchSnapshot(matchId);
    const inn1 = snap.innings.find((i) => i.inningsNumber === 1);
    const inn2 = snap.innings.find((i) => i.inningsNumber === 2);

    let winnerId: string | null = null;
    let loserId: string | null = null;
    let isTie = false;
    let isNoResult = false;
    let marginText = "Match Ended";

    if (!inn1 || !inn2) {
      isNoResult = true;
      marginText = "No Result";
    } else if (inn2.totalRuns > inn1.totalRuns) {
      winnerId = inn2.battingFranchiseId;
      loserId = inn1.battingFranchiseId;
      const wktsRemaining = 10 - inn2.wickets;
      const winnerCode =
        winnerId === snap.homeFranchise.id
          ? snap.homeFranchise.code
          : snap.awayFranchise.code;
      marginText = `${winnerCode} won by ${wktsRemaining} wicket${wktsRemaining === 1 ? "" : "s"}`;
    } else if (inn1.totalRuns > inn2.totalRuns) {
      winnerId = inn1.battingFranchiseId;
      loserId = inn2.battingFranchiseId;
      const runDiff = inn1.totalRuns - inn2.totalRuns;
      const winnerCode =
        winnerId === snap.homeFranchise.id
          ? snap.homeFranchise.code
          : snap.awayFranchise.code;
      marginText = `${winnerCode} won by ${runDiff} run${runDiff === 1 ? "" : "s"}`;
    } else {
      isTie = true;
      marginText = "Match Tied";
    }

    // Player of the Match by impact score
    const impact = new Map<string, number>();
    for (const inn of snap.innings) {
      for (const b of inn.batters) {
        const srBonus = b.ballsFaced >= 10 ? (b.runs / b.ballsFaced) * 10 : 0;
        impact.set(b.playerId, (impact.get(b.playerId) ?? 0) + b.runs + b.sixes * 2 + srBonus);
      }
      for (const bw of inn.bowlers) {
        const econBonus = bw.legalBalls >= 12 ? Math.max(0, 8 - (bw.runsConceded * 6) / bw.legalBalls) * 3 : 0;
        impact.set(bw.playerId, (impact.get(bw.playerId) ?? 0) + bw.wickets * 25 + econBonus);
      }
    }
    let pomId: string | null = null;
    let bestImpact = -1;
    for (const [pid, sc] of impact.entries()) {
      if (sc > bestImpact) {
        bestImpact = sc;
        pomId = pid;
      }
    }

    this.db
      .prepare(
        `INSERT OR REPLACE INTO match_results (id, match_id, tournament_id, winner_franchise_id, loser_franchise_id, is_tie, is_no_result, margin_text, player_of_match_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        `${matchId}-res`,
        matchId,
        snap.match.tournamentId,
        winnerId,
        loserId,
        isTie ? 1 : 0,
        isNoResult ? 1 : 0,
        marginText,
        pomId,
        now
      );

    this.db
      .prepare(
        `UPDATE matches SET status = ?, version = ?, completed_at = ? WHERE id = ?`
      )
      .run(isNoResult ? "NO_RESULT" : "COMPLETED", nextVersion, now, matchId);

    this.db
      .prepare(`UPDATE fixtures SET status = ? WHERE id = ?`)
      .run(isNoResult ? "NO_RESULT" : "COMPLETED", snap.fixture.id);

    // Update standings only for LEAGUE matches
    if (snap.fixture.stage === "LEAGUE" && inn1 && inn2) {
      this.applyLeagueStandingsTx(snap.match.tournamentId, inn1, inn2, winnerId, loserId, isTie, isNoResult);
    }

    // Update player tournament stats for all matches
    if (inn1 || inn2) {
      this.applyPlayerTournamentStatsTx(snap);
    }

    // Check if all 70 league matches are done -> populate Q1 & Eliminator
    if (snap.fixture.stage === "LEAGUE") {
      const remaining = this.db
        .prepare(
          `SELECT COUNT(*) as c FROM fixtures WHERE tournament_id = ? AND stage = 'LEAGUE' AND status NOT IN ('COMPLETED', 'NO_RESULT')`
        )
        .get(snap.match.tournamentId) as { c: number };
      if (remaining.c === 0) {
        const table = this.getStandings();
        if (table.length >= 4) {
          this.db
            .prepare(`UPDATE fixtures SET home_franchise_id = ?, away_franchise_id = ?, status = 'SCHEDULED' WHERE tournament_id = ? AND stage = 'QUALIFIER_1'`)
            .run(table[0].franchiseId, table[1].franchiseId, snap.match.tournamentId);
          this.db
            .prepare(`UPDATE fixtures SET home_franchise_id = ?, away_franchise_id = ?, status = 'SCHEDULED' WHERE tournament_id = ? AND stage = 'ELIMINATOR'`)
            .run(table[2].franchiseId, table[3].franchiseId, snap.match.tournamentId);
        }
      }
    } else if (snap.fixture.stage === "QUALIFIER_1" && winnerId && loserId) {
      this.db
        .prepare(`UPDATE fixtures SET home_franchise_id = ? WHERE tournament_id = ? AND stage = 'FINAL'`)
        .run(winnerId, snap.match.tournamentId);
      this.db
        .prepare(`UPDATE fixtures SET home_franchise_id = ? WHERE tournament_id = ? AND stage = 'QUALIFIER_2'`)
        .run(loserId, snap.match.tournamentId);
    } else if (snap.fixture.stage === "ELIMINATOR" && winnerId) {
      this.db
        .prepare(`UPDATE fixtures SET away_franchise_id = ?, status = 'SCHEDULED' WHERE tournament_id = ? AND stage = 'QUALIFIER_2'`)
        .run(winnerId, snap.match.tournamentId);
    } else if (snap.fixture.stage === "QUALIFIER_2" && winnerId) {
      this.db
        .prepare(`UPDATE fixtures SET away_franchise_id = ?, status = 'SCHEDULED' WHERE tournament_id = ? AND stage = 'FINAL'`)
        .run(winnerId, snap.match.tournamentId);
    }
  }

  private applyLeagueStandingsTx(
    tournamentId: string,
    inn1: InningsState,
    inn2: InningsState,
    winnerId: string | null,
    loserId: string | null,
    isTie: boolean,
    isNoResult: boolean
  ) {
    const team1 = inn1.battingFranchiseId;
    const team2 = inn2.battingFranchiseId;
    const balls1 = effectiveBallsForNRR(inn1.legalBalls, inn1.wickets, 20);
    const balls2 = effectiveBallsForNRR(inn2.legalBalls, inn2.wickets, 20);

    const updateOne = (
      fid: string,
      rf: number,
      bf: number,
      ra: number,
      bb: number
    ) => {
      const cur = this.db
        .prepare(`SELECT * FROM standings WHERE tournament_id = ? AND franchise_id = ?`)
        .get(tournamentId, fid) as Record<string, unknown>;
      const won = !isTie && !isNoResult && winnerId === fid ? 1 : 0;
      const lost = !isTie && !isNoResult && loserId === fid ? 1 : 0;
      const tied = isTie ? 1 : 0;
      const nr = isNoResult ? 1 : 0;
      const ptsAdd = won * 2 + tied * 1 + nr * 1;
      const formChar = won ? "W" : lost ? "L" : nr ? "NR" : "T";
      const formArr = [...JSON.parse(String(cur.form_last_five_json || "[]")), formChar].slice(-5);

      const newRf = Number(cur.runs_for) + rf;
      const newBf = Number(cur.balls_faced) + bf;
      const newRa = Number(cur.runs_against) + ra;
      const newBb = Number(cur.balls_bowled) + bb;
      const nrr = calculateNRR({
        runsFor: newRf,
        ballsFaced: newBf,
        runsAgainst: newRa,
        ballsBowled: newBb,
      });

      this.db
        .prepare(
          `UPDATE standings
           SET played = played + 1, won = won + ?, lost = lost + ?, no_result = no_result + ?, tied = tied + ?,
               points = points + ?, runs_for = ?, balls_faced = ?, runs_against = ?, balls_bowled = ?,
               net_run_rate = ?, form_last_five_json = ?
           WHERE tournament_id = ? AND franchise_id = ?`
        )
        .run(
          won,
          lost,
          nr,
          tied,
          ptsAdd,
          newRf,
          newBf,
          newRa,
          newBb,
          nrr,
          JSON.stringify(formArr),
          tournamentId,
          fid
        );
    };

    updateOne(team1, inn1.totalRuns, balls1, inn2.totalRuns, balls2);
    updateOne(team2, inn2.totalRuns, balls2, inn1.totalRuns, balls1);
  }

  private applyPlayerTournamentStatsTx(snap: MatchStateSnapshot) {
    const appeared = new Set<string>();
    for (const inn of snap.innings) {
      for (const b of inn.batters) appeared.add(b.playerId);
      for (const bw of inn.bowlers) appeared.add(bw.playerId);
      for (const d of inn.deliveries) {
        if (d.isWicket && d.fielderId) appeared.add(d.fielderId);
      }
    }

    for (const pid of appeared) {
      this.db
        .prepare(
          `UPDATE player_tournament_stats SET matches = matches + 1 WHERE tournament_id = ? AND player_id = ?`
        )
        .run(snap.match.tournamentId, pid);
    }

    for (const inn of snap.innings) {
      for (const b of inn.batters) {
        if (b.ballsFaced === 0 && !b.isOut) continue;
        const fifty = b.runs >= 50 && b.runs < 100 ? 1 : 0;
        const hundred = b.runs >= 100 ? 1 : 0;
        const mvpAdd = b.runs * 1.0 + b.fours * 0.5 + b.sixes * 1.5;
        this.db
          .prepare(
            `UPDATE player_tournament_stats
             SET innings_batted = innings_batted + 1,
                 runs = runs + ?,
                 balls_faced = balls_faced + ?,
                 highest_score = MAX(highest_score, ?),
                 not_outs = not_outs + ?,
                 fours = fours + ?,
                 sixes = sixes + ?,
                 fifties = fifties + ?,
                 hundreds = hundreds + ?,
                 mvp_points = mvp_points + ?
             WHERE tournament_id = ? AND player_id = ?`
          )
          .run(
            b.runs,
            b.ballsFaced,
            b.runs,
            b.isOut ? 0 : 1,
            b.fours,
            b.sixes,
            fifty,
            hundred,
            mvpAdd,
            snap.match.tournamentId,
            b.playerId
          );
      }

      for (const bw of inn.bowlers) {
        if (bw.legalBalls === 0 && bw.wides === 0 && bw.noballs === 0) continue;
        const fiveW = bw.wickets >= 5 ? 1 : 0;
        const mvpAdd = bw.wickets * 12 + bw.dotBalls * 0.5;
        const cur = this.db
          .prepare(
            `SELECT best_bowling_wickets, best_bowling_runs FROM player_tournament_stats WHERE tournament_id = ? AND player_id = ?`
          )
          .get(snap.match.tournamentId, bw.playerId) as
          | { best_bowling_wickets: number; best_bowling_runs: number }
          | undefined;
        const betterBest =
          cur &&
          (bw.wickets > cur.best_bowling_wickets ||
            (bw.wickets === cur.best_bowling_wickets &&
              bw.runsConceded < cur.best_bowling_runs));

        this.db
          .prepare(
            `UPDATE player_tournament_stats
             SET innings_bowled = innings_bowled + 1,
                 balls_bowled = balls_bowled + ?,
                 runs_conceded = runs_conceded + ?,
                 wickets = wickets + ?,
                 dot_balls = dot_balls + ?,
                 five_wickets = five_wickets + ?,
                 best_bowling_wickets = ?,
                 best_bowling_runs = ?,
                 mvp_points = mvp_points + ?
             WHERE tournament_id = ? AND player_id = ?`
          )
          .run(
            bw.legalBalls,
            bw.runsConceded,
            bw.wickets,
            bw.dotBalls,
            fiveW,
            betterBest ? bw.wickets : cur?.best_bowling_wickets ?? bw.wickets,
            betterBest ? bw.runsConceded : cur?.best_bowling_runs ?? bw.runsConceded,
            mvpAdd,
            snap.match.tournamentId,
            bw.playerId
          );
      }

      for (const d of inn.deliveries) {
        if (d.isWicket && d.fielderId) {
          const col =
            d.wicketType === "STUMPED"
              ? "stumpings"
              : d.wicketType === "RUN_OUT"
              ? "run_outs"
              : "catches";
          this.db
            .prepare(
              `UPDATE player_tournament_stats
               SET ${col} = ${col} + 1, mvp_points = mvp_points + 4
               WHERE tournament_id = ? AND player_id = ?`
            )
            .run(snap.match.tournamentId, d.fielderId);
        }
      }
    }
  }

  // ==================== STANDINGS, STATS, AWARDS & ADMIN ====================

  getStandings(): StandingRow[] {
    const rows = this.db
      .prepare(
        `SELECT s.*, f.code, f.name, f.short_name, f.primary_color, f.group_name
         FROM standings s
         JOIN franchises f ON f.id = s.franchise_id`
      )
      .all() as Array<Record<string, unknown>>;

    const mapped: StandingRow[] = rows.map((r) => ({
      franchiseId: String(r.franchise_id),
      code: String(r.code),
      name: String(r.name),
      shortName: String(r.short_name),
      primaryColor: String(r.primary_color),
      groupName: r.group_name as "A" | "B",
      played: Number(r.played),
      won: Number(r.won),
      lost: Number(r.lost),
      noResult: Number(r.no_result),
      tied: Number(r.tied),
      points: Number(r.points),
      runsFor: Number(r.runs_for),
      ballsFaced: Number(r.balls_faced),
      runsAgainst: Number(r.runs_against),
      ballsBowled: Number(r.balls_bowled),
      netRunRate: Number(r.net_run_rate),
      formLastFive: JSON.parse(String(r.form_last_five_json || "[]")),
    }));

    return sortStandings(mapped);
  }

  getPlayerTournamentStats(): PlayerTournamentStat[] {
    const rows = this.db
      .prepare(
        `SELECT pts.*, p.full_name, p.role, p.is_overseas, f.code as franchise_code, f.primary_color as franchise_color
         FROM player_tournament_stats pts
         JOIN players p ON p.id = pts.player_id
         JOIN franchises f ON f.id = pts.franchise_id
         ORDER BY pts.runs DESC, pts.wickets DESC, p.batting_rating DESC`
      )
      .all() as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      playerId: String(r.player_id),
      fullName: String(r.full_name),
      franchiseId: String(r.franchise_id),
      franchiseCode: String(r.franchise_code),
      franchiseColor: String(r.franchise_color),
      role: r.role as Player["role"],
      isOverseas: Boolean(r.is_overseas),
      matches: Number(r.matches),
      inningsBatted: Number(r.innings_batted),
      runs: Number(r.runs),
      ballsFaced: Number(r.balls_faced),
      highestScore: Number(r.highest_score),
      notOuts: Number(r.not_outs),
      fours: Number(r.fours),
      sixes: Number(r.sixes),
      fifties: Number(r.fifties),
      hundreds: Number(r.hundreds),
      inningsBowled: Number(r.innings_bowled),
      ballsBowled: Number(r.balls_bowled),
      runsConceded: Number(r.runs_conceded),
      wickets: Number(r.wickets),
      dotBalls: Number(r.dot_balls),
      fiveWickets: Number(r.five_wickets),
      bestBowlingWickets: Number(r.best_bowling_wickets),
      bestBowlingRuns: Number(r.best_bowling_runs),
      catches: Number(r.catches),
      stumpings: Number(r.stumpings),
      runOuts: Number(r.run_outs),
      mvpPoints: Number(r.mvp_points),
    }));
  }

  getPlayerById(playerId: string): {
    player: Player;
    franchise: Franchise | null;
    stat: PlayerTournamentStat | null;
  } | null {
    const pRow = this.db
      .prepare(`SELECT * FROM players WHERE id = ?`)
      .get(playerId) as Record<string, unknown> | undefined;
    if (!pRow) return null;

    const sq = this.db
      .prepare(`SELECT franchise_id FROM squad_players WHERE player_id = ? LIMIT 1`)
      .get(playerId) as { franchise_id: string } | undefined;
    const franchise = sq
      ? this.listFranchises().find((f) => f.id === sq.franchise_id) ?? null
      : null;
    const stat =
      this.getPlayerTournamentStats().find((s) => s.playerId === playerId) ?? null;

    return {
      player: this.mapPlayerRow(pRow),
      franchise,
      stat,
    };
  }

  getAwards(): AwardEntry[] {
    return computeTournamentAwards(this.getPlayerTournamentStats());
  }

  createInvitation(params: {
    email: string;
    role: UserRole;
    franchiseId: string | null;
    createdBy: string;
  }): InvitationRecord {
    const id = uid();
    const token = crypto.randomBytes(16).toString("hex");
    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

    this.db
      .prepare(
        `INSERT INTO invitations (id, tournament_id, email, role, franchise_id, token, expires_at, created_by, created_at)
         VALUES (?, 'tourn-vipl-2026', ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(id, params.email.trim().toLowerCase(), params.role, params.franchiseId, token, expiresAt, params.createdBy, now);

    this.recordAudit(params.createdBy, "INVITATION_CREATED", "invitation", id, {
      email: params.email,
      role: params.role,
    });

    return {
      id,
      email: params.email.trim().toLowerCase(),
      role: params.role,
      franchiseId: params.franchiseId,
      token,
      expiresAt,
      acceptedAt: null,
      createdAt: now,
    };
  }

  listInvitations(): InvitationRecord[] {
    const rows = this.db
      .prepare(`SELECT * FROM invitations ORDER BY created_at DESC LIMIT 50`)
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      email: String(r.email),
      role: r.role as UserRole,
      franchiseId: r.franchise_id ? String(r.franchise_id) : null,
      token: String(r.token),
      expiresAt: String(r.expires_at),
      acceptedAt: r.accepted_at ? String(r.accepted_at) : null,
      createdAt: String(r.created_at),
    }));
  }

  addPlayerToFranchise(params: {
    franchiseId: string;
    fullName: string;
    country: string;
    role: Player["role"];
    battingStyle: Player["battingStyle"];
    bowlingStyle: string;
    battingRating: number;
    bowlingRating: number;
    fieldingRating: number;
    wicketkeepingAbility?: number;
    jerseyNumber?: number;
    acquisitionPriceCr?: number;
    actorUserId: string;
  }): Player {
    const playerId = uid();
    const isOverseas = params.country.trim().toLowerCase() !== "india";
    const wk =
      params.wicketkeepingAbility ?? (params.role === "WICKET_KEEPER" ? 86 : 12);

    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db
        .prepare(
          `INSERT INTO players (
            id, full_name, country, nationality, batting_style, bowling_style, role, is_overseas,
            wicketkeeping_ability, batting_rating, bowling_rating, fielding_rating,
            powerplay_skill, death_skill, spin_skill, pace_skill, career_peak_note,
            technical_strengths_json, technical_weaknesses_json, verified_stats_json, rating_source
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]', NULL, 'ADMIN_REGISTERED')`
        )
        .run(
          playerId,
          params.fullName.trim(),
          params.country.trim(),
          params.country.trim(),
          params.battingStyle,
          params.bowlingStyle.trim(),
          params.role,
          isOverseas ? 1 : 0,
          wk,
          params.battingRating,
          params.bowlingRating,
          params.fieldingRating,
          params.battingRating,
          params.role === "BOWLER" ? params.bowlingRating : params.battingRating,
          params.battingRating,
          params.battingRating,
          "Admin registered Virtual IPL player"
        );

      this.db
        .prepare(
          `INSERT INTO squad_players (id, tournament_id, franchise_id, player_id, jersey_number, acquisition_price_cr, is_active)
           VALUES (?, 'tourn-vipl-2026', ?, ?, ?, ?, 1)`
        )
        .run(
          uid(),
          params.franchiseId,
          playerId,
          params.jerseyNumber ?? 99,
          params.acquisitionPriceCr ?? 2.0
        );

      this.db
        .prepare(
          `INSERT INTO player_tournament_stats (id, tournament_id, player_id, franchise_id) VALUES (?, 'tourn-vipl-2026', ?, ?)`
        )
        .run(uid(), playerId, params.franchiseId);

      this.recordAudit(params.actorUserId, "PLAYER_REGISTERED", "player", playerId, {
        fullName: params.fullName,
        franchiseId: params.franchiseId,
      });

      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }

    return this.getPlayerById(playerId)!.player;
  }

  assignFranchiseOwner(params: {
    franchiseId: string;
    userId: string;
    actorUserId: string;
  }) {
    const now = new Date().toISOString();
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db
        .prepare(`DELETE FROM franchise_owners WHERE franchise_id = ? OR user_id = ?`)
        .run(params.franchiseId, params.userId);
      this.db
        .prepare(
          `INSERT INTO franchise_owners (id, tournament_id, franchise_id, user_id, assigned_at) VALUES (?, 'tourn-vipl-2026', ?, ?, ?)`
        )
        .run(uid(), params.franchiseId, params.userId, now);
      this.db
        .prepare(`UPDATE users SET role = 'FRANCHISE_OWNER' WHERE id = ? AND role = 'SPECTATOR'`)
        .run(params.userId);
      this.recordAudit(params.actorUserId, "FRANCHISE_OWNER_ASSIGNED", "franchise", params.franchiseId, {
        userId: params.userId,
      });
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }

  updateTournamentSettings(params: {
    name?: string;
    oversPerInnings?: number;
    fixtureScheduleLocked?: boolean;
    actorUserId: string;
  }): Tournament {
    this.db
      .prepare(
        `UPDATE tournaments
         SET name = COALESCE(?, name),
             overs_per_innings = COALESCE(?, overs_per_innings),
             fixture_schedule_locked = COALESCE(?, fixture_schedule_locked)
         WHERE id = 'tourn-vipl-2026'`
      )
      .run(
        params.name ?? null,
        params.oversPerInnings ?? null,
        params.fixtureScheduleLocked !== undefined
          ? params.fixtureScheduleLocked
            ? 1
            : 0
          : null
      );

    this.recordAudit(params.actorUserId, "TOURNAMENT_SETTINGS_UPDATED", "tournament", "tourn-vipl-2026", params);
    return this.getTournament();
  }

  listAuditLogs(limit = 50): AuditLogEntry[] {
    const rows = this.db
      .prepare(
        `SELECT a.*, u.display_name as actor_name
         FROM audit_logs a
         LEFT JOIN users u ON u.id = a.actor_user_id
         ORDER BY a.created_at DESC
         LIMIT ?`
      )
      .all(limit) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      actorUserId: r.actor_user_id ? String(r.actor_user_id) : null,
      actorName: r.actor_name ? String(r.actor_name) : null,
      action: String(r.action),
      entityType: String(r.entity_type),
      entityId: r.entity_id ? String(r.entity_id) : null,
      metadata: JSON.parse(String(r.metadata_json || "{}")),
      createdAt: String(r.created_at),
    }));
  }

  private recordAudit(
    actorUserId: string | null,
    action: string,
    entityType: string,
    entityId: string | null,
    metadata: Record<string, unknown>
  ) {
    this.db
      .prepare(
        `INSERT INTO audit_logs (id, tournament_id, actor_user_id, action, entity_type, entity_id, metadata_json, created_at)
         VALUES (?, 'tourn-vipl-2026', ?, ?, ?, ?, ?, ?)`
      )
      .run(
        uid(),
        actorUserId,
        action,
        entityType,
        entityId,
        JSON.stringify(metadata),
        new Date().toISOString()
      );
  }
}

const globalForStore = globalThis as unknown as {
  __viplLocalStore?: LocalTournamentStore;
};

export function getStore(): LocalTournamentStore {
  if (!globalForStore.__viplLocalStore) {
    globalForStore.__viplLocalStore = new LocalTournamentStore();
  }
  return globalForStore.__viplLocalStore;
}
