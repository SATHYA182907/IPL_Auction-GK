import { describe, expect, it } from "vitest";
import { resolveNextDelivery } from "@/engine/match-state/deliveryResolver";
import { calculateNRR, effectiveBallsForNRR } from "@/engine/analytics/standingsAndAwards";
import { SEED_PLAYERS } from "@/config/seedPlayers";
import { FRANCHISE_CONFIGS } from "@/config/franchises";
import type { InningsState, Player, TeamTactics, Venue } from "@/types/cricket";

function toPlayers(code: string): Player[] {
  return SEED_PLAYERS.filter((p) => p.franchiseCode === code)
    .slice(0, 11)
    .map((p, idx) => ({
      id: `${code}-p-${idx}`,
      fullName: p.fullName,
      country: p.country,
      nationality: p.nationality,
      battingStyle: p.battingStyle,
      bowlingStyle: p.bowlingStyle,
      role: p.role,
      isOverseas: p.isOverseas,
      wicketkeepingAbility: p.wicketkeepingAbility,
      battingRating: p.battingRating,
      bowlingRating: p.bowlingRating,
      fieldingRating: p.fieldingRating,
      powerplaySkill: p.powerplaySkill,
      deathSkill: p.deathSkill,
      spinSkill: p.spinSkill,
      paceSkill: p.paceSkill,
      careerPeakNote: p.careerPeakNote,
      technicalStrengths: p.technicalStrengths,
      technicalWeaknesses: p.technicalWeaknesses,
      verifiedStats: p.verifiedStats,
      ratingSource: "VIRTUAL_IPL_ESTIMATED_V1",
    }));
}

const defaultVenue: Venue = {
  id: "v1",
  name: FRANCHISE_CONFIGS[1].venue.name,
  city: FRANCHISE_CONFIGS[1].venue.city,
  country: "India",
  capacity: 33108,
  pitchPaceRating: 7.9,
  pitchSpinRating: 5.8,
  pitchBounce: 7.8,
  boundaryAvgMeters: 64,
  dewLikelihood: 0.72,
};

function makeTactics(franchiseId: string): TeamTactics {
  return {
    id: `tac-${franchiseId}`,
    tournamentId: "t1",
    franchiseId,
    fixtureId: null,
    powerplayApproach: "AGGRESSIVE",
    middleApproach: "BALANCED",
    deathApproach: "ACCELERATE",
    riskTolerance: 55,
    preferredMatchups: {},
    newBallPriority: "SWING_STRIKE",
    spinStrategy: "CONTROL_MIDDLE",
    deathBowlingPriority: "YORKER_PACE",
    bowlingRotation: [],
    fieldingStance: "BALANCED",
    isLocked: true,
    updatedBy: null,
    updatedAt: new Date().toISOString(),
  };
}

function makeEmptyInnings(
  battingId: string,
  bowlingId: string,
  targetRuns: number | null = null
): InningsState {
  return {
    id: "inn-1",
    matchId: "m-1",
    inningsNumber: targetRuns === null ? 1 : 2,
    battingFranchiseId: battingId,
    bowlingFranchiseId: bowlingId,
    totalRuns: 0,
    wickets: 0,
    legalBalls: 0,
    extrasWides: 0,
    extrasNoballs: 0,
    extrasByes: 0,
    extrasLegbyes: 0,
    targetRuns,
    strikerId: null,
    nonStrikerId: null,
    currentBowlerId: null,
    freeHitNext: false,
    isCompleted: false,
    batters: [],
    bowlers: [],
    partnerships: [],
    fallOfWickets: [],
    deliveries: [],
  };
}

describe("Cricket Simulation Engine", () => {
  it("simulates a complete deterministic T20 innings with valid cricket invariants", () => {
    const csk = toPlayers("CSK");
    const mi = toPlayers("MI");
    const batTactics = makeTactics("CSK");
    const bowlTactics = makeTactics("MI");

    let innings = makeEmptyInnings("CSK", "MI");
    let guard = 0;

    while (!innings.isCompleted && guard < 220) {
      guard++;
      const res = resolveNextDelivery({
        matchId: "m-1",
        matchSeed: "seed-test-2026",
        oversPerInnings: 20,
        venue: defaultVenue,
        dewFactor: 0.4,
        innings,
        battingXI: csk,
        bowlingXI: mi,
        battingTactics: batTactics,
        bowlingTactics: bowlTactics,
        bowlingWicketkeeperId: mi.find((p) => p.role === "WICKET_KEEPER")?.id ?? null,
        idempotencyKey: `k-${guard}`,
      });
      innings = res.updatedInnings;
    }

    expect(innings.isCompleted).toBe(true);
    expect(innings.legalBalls).toBeLessThanOrEqual(120);
    expect(innings.wickets).toBeLessThanOrEqual(10);
    expect(innings.wickets === 10 || innings.legalBalls === 120).toBe(true);

    // Every bowler respects the 4-over (24 legal balls) cap
    for (const fig of innings.bowlers) {
      expect(fig.legalBalls).toBeLessThanOrEqual(24);
    }

    // Sum of batter runs + extras equals totalRuns
    const batterRunsSum = innings.batters.reduce((s, b) => s + b.runs, 0);
    const extrasSum =
      innings.extrasWides +
      innings.extrasNoballs +
      innings.extrasByes +
      innings.extrasLegbyes;
    expect(batterRunsSum + extrasSum).toBe(innings.totalRuns);

    // Replaying with exact same seed produces identical outcome
    let replay = makeEmptyInnings("CSK", "MI");
    let replayGuard = 0;
    while (!replay.isCompleted && replayGuard < 220) {
      replayGuard++;
      replay = resolveNextDelivery({
        matchId: "m-1",
        matchSeed: "seed-test-2026",
        oversPerInnings: 20,
        venue: defaultVenue,
        dewFactor: 0.4,
        innings: replay,
        battingXI: csk,
        bowlingXI: mi,
        battingTactics: batTactics,
        bowlingTactics: bowlTactics,
        bowlingWicketkeeperId: mi.find((p) => p.role === "WICKET_KEEPER")?.id ?? null,
        idempotencyKey: `k-${replayGuard}`,
      }).updatedInnings;
    }

    expect(replay.totalRuns).toBe(innings.totalRuns);
    expect(replay.wickets).toBe(innings.wickets);
    expect(replay.legalBalls).toBe(innings.legalBalls);
  });

  it("stops the 2nd innings immediately when target is chased", () => {
    const csk = toPlayers("CSK");
    const mi = toPlayers("MI");
    const batTactics = makeTactics("MI");
    const bowlTactics = makeTactics("CSK");

    let innings = makeEmptyInnings("MI", "CSK", 25);
    let step = 0;
    while (!innings.isCompleted && step < 150) {
      step++;
      innings = resolveNextDelivery({
        matchId: "m-2",
        matchSeed: "chase-seed-1",
        oversPerInnings: 20,
        venue: defaultVenue,
        dewFactor: 0.6,
        innings,
        battingXI: mi,
        bowlingXI: csk,
        battingTactics: batTactics,
        bowlingTactics: bowlTactics,
        bowlingWicketkeeperId: csk.find((p) => p.role === "WICKET_KEEPER")?.id ?? null,
        idempotencyKey: `chase-${step}`,
      }).updatedInnings;
    }

    expect(innings.isCompleted).toBe(true);
    expect(innings.totalRuns).toBeGreaterThanOrEqual(25);
    expect(innings.legalBalls).toBeLessThan(120);
  });

  it("calculates official IPL NRR including all-out 20-over adjustment", () => {
    // Team bowled out for 120 in 16 overs -> effective balls for NRR is 120 (20 overs)
    expect(effectiveBallsForNRR(96, 10, 20)).toBe(120);
    expect(effectiveBallsForNRR(96, 7, 20)).toBe(96);

    const nrr = calculateNRR({
      runsFor: 180,
      ballsFaced: 120, // 9.00 RPO
      runsAgainst: 150,
      ballsBowled: 120, // 7.50 RPO
    });
    expect(nrr).toBe(1.5);
  });
});
