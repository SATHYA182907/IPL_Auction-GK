export type UserRole = "ADMIN" | "FRANCHISE_OWNER" | "MATCH_HOST" | "SPECTATOR";

export type MatchStage =
  | "LEAGUE"
  | "QUALIFIER_1"
  | "ELIMINATOR"
  | "QUALIFIER_2"
  | "FINAL";

export type MatchStatus =
  | "UNSCHEDULED"
  | "PROPOSED"
  | "SCHEDULED"
  | "PRE_MATCH"
  | "LIVE"
  | "INNINGS_BREAK"
  | "PAUSED"
  | "COMPLETED"
  | "NO_RESULT";

export type PlayerRole =
  | "BATTER"
  | "BOWLER"
  | "ALL_ROUNDER"
  | "WICKET_KEEPER";

export type BattingStyle = "RIGHT_HAND" | "LEFT_HAND";

export type ExtraType = "WIDE" | "NO_BALL" | "BYE" | "LEG_BYE";

export type WicketType =
  | "BOWLED"
  | "CAUGHT"
  | "LBW"
  | "RUN_OUT"
  | "STUMPED"
  | "HIT_WICKET";

export type PowerplayApproach =
  | "CONSERVATIVE"
  | "BALANCED"
  | "AGGRESSIVE"
  | "ULTRA_ATTACK";

export type MiddleApproach =
  | "ANCHOR"
  | "BALANCED"
  | "PRESSURE_SPIN"
  | "ACCELERATE";

export type DeathApproach =
  | "CONSOLIDATE"
  | "BALANCED"
  | "ACCELERATE"
  | "ALL_OUT";

export type FieldingStance =
  | "AGGRESSIVE"
  | "BALANCED"
  | "DEFENSIVE"
  | "BOUNDARY_PROTECTION";

export interface AppUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
  franchiseId: string | null;
  createdAt: string;
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  country: string;
  capacity: number;
  pitchPaceRating: number;
  pitchSpinRating: number;
  pitchBounce: number;
  boundaryAvgMeters: number;
  dewLikelihood: number;
}

export interface Franchise {
  id: string;
  tournamentId: string;
  code: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  homeVenueId: string;
  homeVenueName?: string;
  homeCity?: string;
  tagline: string;
  crestVariant: string;
  groupName: "A" | "B";
  ownerId: string | null;
  ownerName: string | null;
}

export interface VerifiedCareerStats {
  sourceLabel: string;
  note: string;
  matches?: number;
  runs?: number;
  wickets?: number;
}

export interface Player {
  id: string;
  fullName: string;
  country: string;
  nationality: string;
  battingStyle: BattingStyle;
  bowlingStyle: string;
  role: PlayerRole;
  isOverseas: boolean;
  wicketkeepingAbility: number;
  battingRating: number;
  bowlingRating: number;
  fieldingRating: number;
  powerplaySkill: number;
  deathSkill: number;
  spinSkill: number;
  paceSkill: number;
  careerPeakNote: string;
  technicalStrengths: string[];
  technicalWeaknesses: string[];
  verifiedStats: VerifiedCareerStats | null;
  ratingSource: string;
}

export interface SquadPlayer extends Player {
  squadPlayerId: string;
  franchiseId: string;
  jerseyNumber: number;
  acquisitionPriceCr: number;
  isActive: boolean;
}

export interface PlayingXI {
  id: string;
  tournamentId: string;
  franchiseId: string;
  fixtureId: string | null;
  playerIds: string[];
  captainId: string;
  wicketkeeperId: string;
  battingOrder: string[];
  status: "DRAFT" | "LOCKED";
  lockedAt: string | null;
  updatedBy: string | null;
  updatedAt: string;
}

export interface TeamTactics {
  id: string;
  tournamentId: string;
  franchiseId: string;
  fixtureId: string | null;
  powerplayApproach: PowerplayApproach;
  middleApproach: MiddleApproach;
  deathApproach: DeathApproach;
  riskTolerance: number;
  preferredMatchups: Record<string, string>;
  newBallPriority: string;
  spinStrategy: string;
  deathBowlingPriority: string;
  bowlingRotation: string[];
  fieldingStance: FieldingStance;
  isLocked: boolean;
  updatedBy: string | null;
  updatedAt: string;
}

export interface Tournament {
  id: string;
  name: string;
  seasonLabel: string;
  status: "DRAFT" | "ACTIVE" | "PLAYOFFS" | "COMPLETED";
  oversPerInnings: number;
  maxOverseasXi: number;
  fixtureScheduleLocked: boolean;
  groupConfig: {
    groupA: string[];
    groupB: string[];
    repeatPairs: Array<[string, string]>;
  };
}

export interface Fixture {
  id: string;
  tournamentId: string;
  matchNumber: number;
  stage: MatchStage;
  homeFranchiseId: string | null;
  awayFranchiseId: string | null;
  venueId: string | null;
  hostUserId: string | null;
  scheduledAt: string | null;
  proposedAt: string | null;
  proposedBy: string | null;
  homeConfirmed: boolean;
  awayConfirmed: boolean;
  status: MatchStatus;
  matchId?: string | null;
  resultSummary?: string | null;
}

export interface DeliveryRecord {
  id: string;
  matchId: string;
  inningsId: string;
  sequenceNumber: number;
  overNumber: number;
  ballInOver: number;
  isLegalDelivery: boolean;
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  runsBatter: number;
  runsExtras: number;
  extraType: ExtraType | null;
  isBoundaryFour: boolean;
  isBoundarySix: boolean;
  isWicket: boolean;
  wicketType: WicketType | null;
  dismissedPlayerId: string | null;
  fielderId: string | null;
  commentary: string;
  idempotencyKey: string;
  createdAt: string;
}

export interface BatterInnings {
  id: string;
  playerId: string;
  playerName: string;
  battingPosition: number;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalText: string | null;
  bowlerId: string | null;
  fielderId: string | null;
}

export interface BowlingFigure {
  id: string;
  playerId: string;
  playerName: string;
  legalBalls: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  wides: number;
  noballs: number;
  dotBalls: number;
}

export interface Partnership {
  id: string;
  wicketNumber: number;
  batter1Id: string;
  batter1Name: string;
  batter2Id: string;
  batter2Name: string;
  runs: number;
  balls: number;
  isActive: boolean;
}

export interface FallOfWicket {
  id: string;
  wicketNumber: number;
  scoreAtFall: number;
  overAtFall: string;
  dismissedPlayerId: string;
  dismissedPlayerName: string;
}

export interface InningsState {
  id: string;
  matchId: string;
  inningsNumber: 1 | 2;
  battingFranchiseId: string;
  bowlingFranchiseId: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  extrasWides: number;
  extrasNoballs: number;
  extrasByes: number;
  extrasLegbyes: number;
  targetRuns: number | null;
  strikerId: string | null;
  nonStrikerId: string | null;
  currentBowlerId: string | null;
  freeHitNext: boolean;
  isCompleted: boolean;
  batters: BatterInnings[];
  bowlers: BowlingFigure[];
  partnerships: Partnership[];
  fallOfWickets: FallOfWicket[];
  deliveries: DeliveryRecord[];
}

export interface MatchResult {
  id: string;
  matchId: string;
  winnerFranchiseId: string | null;
  loserFranchiseId: string | null;
  isTie: boolean;
  isNoResult: boolean;
  marginText: string;
  playerOfMatchId: string | null;
  playerOfMatchName?: string | null;
}

export interface MatchStateSnapshot {
  match: {
    id: string;
    fixtureId: string;
    tournamentId: string;
    matchNumber: number;
    stage: MatchStage;
    engineVersion: string;
    status: MatchStatus;
    version: number;
    tossWinnerFranchiseId: string | null;
    tossDecision: "BAT" | "BOWL" | null;
    currentInnings: 1 | 2;
    weatherCondition: string;
    dewFactor: number;
    startedAt: string | null;
    completedAt: string | null;
  };
  fixture: Fixture;
  venue: Venue;
  homeFranchise: Franchise;
  awayFranchise: Franchise;
  innings: InningsState[];
  result: MatchResult | null;
  playersById: Record<string, Player>;
  hostUser: { id: string; displayName: string } | null;
}

export interface StandingRow {
  franchiseId: string;
  code: string;
  name: string;
  shortName: string;
  primaryColor: string;
  groupName: "A" | "B";
  played: number;
  won: number;
  lost: number;
  noResult: number;
  tied: number;
  points: number;
  runsFor: number;
  ballsFaced: number;
  runsAgainst: number;
  ballsBowled: number;
  netRunRate: number;
  formLastFive: string[];
}

export interface PlayerTournamentStat {
  playerId: string;
  fullName: string;
  franchiseId: string;
  franchiseCode: string;
  franchiseColor: string;
  role: PlayerRole;
  isOverseas: boolean;
  matches: number;
  inningsBatted: number;
  runs: number;
  ballsFaced: number;
  highestScore: number;
  notOuts: number;
  fours: number;
  sixes: number;
  fifties: number;
  hundreds: number;
  inningsBowled: number;
  ballsBowled: number;
  runsConceded: number;
  wickets: number;
  dotBalls: number;
  fiveWickets: number;
  bestBowlingWickets: number;
  bestBowlingRuns: number;
  catches: number;
  stumpings: number;
  runOuts: number;
  mvpPoints: number;
}

export interface AwardEntry {
  awardKey: string;
  awardTitle: string;
  subtitle: string;
  accent: "GOLD" | "PURPLE" | "BLUE" | "EMERALD";
  playerId: string | null;
  playerName: string | null;
  franchiseId: string | null;
  franchiseCode: string | null;
  metricValue: string;
  secondaryMetric: string;
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string | null;
  actorName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface InvitationRecord {
  id: string;
  email: string;
  role: UserRole;
  franchiseId: string | null;
  token: string;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
}
