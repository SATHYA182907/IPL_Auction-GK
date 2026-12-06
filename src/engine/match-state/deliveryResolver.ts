import { SeededRng } from "@/engine/core/prng";
import { computeEnvironmentModifiers, getMatchPhase } from "@/engine/pitch/venueModifiers";
import { computeBattingIntent, isSpinBowler } from "@/engine/batting/battingModel";
import { computeBowlingThreat, selectNextBowler } from "@/engine/bowling/bowlingModel";
import { computeFieldingModifiers, pickFielder } from "@/engine/fielding/fieldingModel";
import { generateDeliveryCommentary } from "@/engine/commentary/commentaryGenerator";
import type {
  BatterInnings,
  BowlingFigure,
  DeliveryRecord,
  ExtraType,
  FallOfWicket,
  InningsState,
  Partnership,
  Player,
  TeamTactics,
  Venue,
  WicketType,
} from "@/types/cricket";

export const SIMULATION_ENGINE_VERSION = "1.0.0";

export interface ResolveDeliveryInput {
  matchId: string;
  matchSeed: string;
  oversPerInnings: number;
  venue: Venue;
  dewFactor: number;
  innings: InningsState;
  battingXI: Player[];
  bowlingXI: Player[];
  battingTactics: TeamTactics;
  bowlingTactics: TeamTactics;
  bowlingWicketkeeperId: string | null;
  idempotencyKey: string;
}

export interface ResolveDeliveryResult {
  delivery: DeliveryRecord;
  updatedInnings: InningsState;
  inningsCompletedNow: boolean;
}

export function resolveNextDelivery(input: ResolveDeliveryInput): ResolveDeliveryResult {
  const {
    matchId,
    matchSeed,
    oversPerInnings,
    venue,
    dewFactor,
    innings,
    battingXI,
    bowlingXI,
    battingTactics,
    bowlingTactics,
    bowlingWicketkeeperId,
    idempotencyKey,
  } = input;

  if (innings.isCompleted) {
    throw new Error("Cannot simulate delivery on a completed innings");
  }

  const playersMap = new Map<string, Player>();
  for (const p of battingXI) playersMap.set(p.id, p);
  for (const p of bowlingXI) playersMap.set(p.id, p);

  // Clone mutable structures cleanly
  const batters: BatterInnings[] = innings.batters.map((b) => ({ ...b }));
  const bowlers: BowlingFigure[] = innings.bowlers.map((b) => ({ ...b }));
  const partnerships: Partnership[] = innings.partnerships.map((p) => ({ ...p }));
  const fallOfWickets: FallOfWicket[] = innings.fallOfWickets.map((f) => ({ ...f }));
  const deliveries: DeliveryRecord[] = [...innings.deliveries];

  // Ensure initial batters & bowler exist
  const strikerId = innings.strikerId ?? battingXI[0].id;
  const nonStrikerId = innings.nonStrikerId ?? battingXI[1].id;
  const currentBowlerId =
    innings.currentBowlerId ??
    selectNextBowler({
      bowlingXI,
      bowlingFigures: bowlers,
      previousBowlerId: null,
      completedOvers: 0,
      tactics: bowlingTactics,
    }).id;

  const ensureBatter = (playerId: string, position: number): BatterInnings => {
    let found = batters.find((b) => b.playerId === playerId);
    if (!found) {
      const player = playersMap.get(playerId)!;
      found = {
        id: `${innings.id}-bat-${playerId}`,
        playerId,
        playerName: player.fullName,
        battingPosition: position,
        runs: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
        dismissalText: null,
        bowlerId: null,
        fielderId: null,
      };
      batters.push(found);
    }
    return found;
  };

  const ensureBowler = (playerId: string): BowlingFigure => {
    let found = bowlers.find((b) => b.playerId === playerId);
    if (!found) {
      const player = playersMap.get(playerId)!;
      found = {
        id: `${innings.id}-bowl-${playerId}`,
        playerId,
        playerName: player.fullName,
        legalBalls: 0,
        maidens: 0,
        runsConceded: 0,
        wickets: 0,
        wides: 0,
        noballs: 0,
        dotBalls: 0,
      };
      bowlers.push(found);
    }
    return found;
  };

  const strikerEntry = ensureBatter(strikerId, battingXI.findIndex((p) => p.id === strikerId) + 1 || 1);
  ensureBatter(nonStrikerId, battingXI.findIndex((p) => p.id === nonStrikerId) + 1 || 2);
  const bowlerEntry = ensureBowler(currentBowlerId);

  let activePartnership = partnerships.find((p) => p.isActive);
  if (!activePartnership) {
    activePartnership = {
      id: `${innings.id}-p-${innings.wickets + 1}`,
      wicketNumber: innings.wickets + 1,
      batter1Id: strikerId,
      batter1Name: playersMap.get(strikerId)!.fullName,
      batter2Id: nonStrikerId,
      batter2Name: playersMap.get(nonStrikerId)!.fullName,
      runs: 0,
      balls: 0,
      isActive: true,
    };
    partnerships.push(activePartnership);
  }

  const striker = playersMap.get(strikerId)!;
  const bowler = playersMap.get(currentBowlerId)!;
  const keeper =
    (bowlingWicketkeeperId ? playersMap.get(bowlingWicketkeeperId) : null) ??
    bowlingXI.find((p) => p.role === "WICKET_KEEPER") ??
    bowlingXI[0];

  const sequenceNumber = deliveries.length + 1;
  const rng = new SeededRng(`${matchSeed}:inn${innings.inningsNumber}:seq${sequenceNumber}`);

  const completedOvers = Math.floor(innings.legalBalls / 6);
  const phase = getMatchPhase(completedOvers);
  const env = computeEnvironmentModifiers(venue, innings.inningsNumber, dewFactor);
  const fielding = computeFieldingModifiers(bowlingXI, bowlingTactics.fieldingStance);

  const currentRunRate =
    innings.legalBalls > 0 ? (innings.totalRuns * 6) / innings.legalBalls : 7.5;
  const maxBalls = oversPerInnings * 6;
  const remainingBalls = Math.max(1, maxBalls - innings.legalBalls);
  const requiredRunRate =
    innings.targetRuns !== null
      ? ((innings.targetRuns - innings.totalRuns) * 6) / remainingBalls
      : null;

  const battingIntent = computeBattingIntent({
    batter: striker,
    bowler,
    phase,
    tactics: battingTactics,
    wicketsDown: innings.wickets,
    requiredRunRate,
    currentRunRate,
    isFreeHit: innings.freeHitNext,
  });

  const bowlingThreat = computeBowlingThreat({
    bowler,
    phase,
    paceHelp: env.paceHelp,
    spinHelp: env.spinHelp,
    tactics: bowlingTactics,
  });

  // Step 1: Check extras (Wide or No-Ball) before ball-off-bat
  const wideProb = bowlingThreat.extraRate * 0.72 * env.extraRisk;
  const noBallProb = bowlingThreat.extraRate * 0.28;
  const extraRoll = rng.next();

  let isLegalDelivery = true;
  let extraType: ExtraType | null = null;
  let runsBatter = 0;
  let runsExtras = 0;
  let isBoundaryFour = false;
  let isBoundarySix = false;
  let isWicket = false;
  let wicketType: WicketType | null = null;
  let dismissedPlayerId: string | null = null;
  let fielderId: string | null = null;
  let fielder: Player | null = null;
  let nextFreeHit = innings.freeHitNext;

  const overNumber = Math.floor(innings.legalBalls / 6);
  const ballInOver = (innings.legalBalls % 6) + 1;

  if (extraRoll < wideProb) {
    isLegalDelivery = false;
    extraType = "WIDE";
    runsExtras = 1;
    bowlerEntry.wides += 1;
    bowlerEntry.runsConceded += 1;
    // Free hit carries forward on a wide
  } else if (extraRoll < wideProb + noBallProb) {
    isLegalDelivery = false;
    extraType = "NO_BALL";
    runsExtras = 1;
    nextFreeHit = true;
    bowlerEntry.noballs += 1;
    strikerEntry.ballsFaced += 1;
    activePartnership.balls += 1;

    // Resolve batter runs off the no-ball
    const nbOutcome = rng.pickWeighted({
      DOT: 26,
      ONE: 32,
      TWO: 10,
      FOUR: Math.round(20 * battingIntent.boundaryBoost),
      SIX: Math.round(12 * battingIntent.boundaryBoost),
    });
    if (nbOutcome === "ONE") runsBatter = 1;
    else if (nbOutcome === "TWO") runsBatter = 2;
    else if (nbOutcome === "FOUR") {
      runsBatter = 4;
      isBoundaryFour = true;
    } else if (nbOutcome === "SIX") {
      runsBatter = 6;
      isBoundarySix = true;
    }

    strikerEntry.runs += runsBatter;
    if (isBoundaryFour) strikerEntry.fours += 1;
    if (isBoundarySix) strikerEntry.sixes += 1;
    bowlerEntry.runsConceded += 1 + runsBatter;
  } else {
    // Legal delivery!
    const wasFreeHit = innings.freeHitNext;
    nextFreeHit = false;
    strikerEntry.ballsFaced += 1;
    bowlerEntry.legalBalls += 1;
    activePartnership.balls += 1;

    // Weighted T20 outcome distribution calibrated for ~165-195 par scores
    const boundaryScale = battingIntent.boundaryBoost * env.boundaryEase / Math.max(0.75, bowlingThreat.controlFactor * 0.95);
    const wicketScale = battingIntent.wicketRiskMultiplier * bowlingThreat.wicketThreat;

    const weights = {
      DOT: Math.max(14, 34 * bowlingThreat.controlFactor / Math.max(0.8, battingIntent.aggressionMultiplier * 0.92)),
      ONE: 34 * battingIntent.rotationBoost,
      TWO: 7.5 * battingIntent.rotationBoost,
      THREE: 0.9,
      FOUR: 12.2 * boundaryScale,
      SIX: 6.4 * boundaryScale,
      LEG_BYE: 1.8,
      WICKET: wasFreeHit ? 0.35 : 5.0 * wicketScale,
    };

    const outcome = rng.pickWeighted(weights);

    if (outcome === "DOT") {
      runsBatter = 0;
      bowlerEntry.dotBalls += 1;
    } else if (outcome === "ONE") {
      runsBatter = 1;
    } else if (outcome === "TWO") {
      runsBatter = 2;
    } else if (outcome === "THREE") {
      runsBatter = 3;
    } else if (outcome === "FOUR") {
      // Boundary save check
      if (rng.next() < fielding.boundarySaveProb) {
        runsBatter = 2;
      } else {
        runsBatter = 4;
        isBoundaryFour = true;
        strikerEntry.fours += 1;
      }
    } else if (outcome === "SIX") {
      runsBatter = 6;
      isBoundarySix = true;
      strikerEntry.sixes += 1;
    } else if (outcome === "LEG_BYE") {
      extraType = rng.next() < 0.78 ? "LEG_BYE" : "BYE";
      runsExtras = rng.next() < 0.8 ? 1 : 4;
      bowlerEntry.dotBalls += 1;
    } else if (outcome === "WICKET") {
      // Catch drop check on aerial balls
      const spinner = isSpinBowler(bowler.bowlingStyle);
      const possibleType: WicketType = wasFreeHit
        ? "RUN_OUT"
        : rng.pickWeighted({
            CAUGHT: 58,
            BOWLED: 18,
            LBW: 13,
            RUN_OUT: 6,
            STUMPED: spinner ? 5 : 0,
          });

      if (possibleType === "CAUGHT" && rng.next() > fielding.catchSuccessProb) {
        // Dropped catch -> 1 run!
        runsBatter = 1;
      } else {
        isWicket = true;
        wicketType = possibleType;
        dismissedPlayerId = strikerId;
        strikerEntry.isOut = true;
        strikerEntry.bowlerId = possibleType === "RUN_OUT" ? null : bowler.id;

        if (possibleType === "CAUGHT" || possibleType === "RUN_OUT") {
          fielder = pickFielder(bowlingXI, bowler.id, rng);
          fielderId = fielder.id;
          strikerEntry.fielderId = fielderId;
        } else if (possibleType === "STUMPED") {
          fielder = keeper;
          fielderId = keeper.id;
          strikerEntry.fielderId = fielderId;
        }

        if (possibleType !== "RUN_OUT") {
          bowlerEntry.wickets += 1;
          bowlerEntry.dotBalls += 1;
        }

        if (possibleType === "BOWLED") {
          strikerEntry.dismissalText = `b ${bowler.fullName}`;
        } else if (possibleType === "LBW") {
          strikerEntry.dismissalText = `lbw b ${bowler.fullName}`;
        } else if (possibleType === "CAUGHT") {
          strikerEntry.dismissalText =
            fielderId === bowler.id
              ? `c & b ${bowler.fullName}`
              : `c ${fielder?.fullName ?? "Fielder"} b ${bowler.fullName}`;
        } else if (possibleType === "STUMPED") {
          strikerEntry.dismissalText = `st ${keeper.fullName} b ${bowler.fullName}`;
        } else if (possibleType === "RUN_OUT") {
          strikerEntry.dismissalText = `run out (${fielder?.fullName ?? "Fielder"})`;
        }
      }
    }

    strikerEntry.runs += runsBatter;
    bowlerEntry.runsConceded += runsBatter;
  }

  // Update innings totals
  const totalRunsAdded = runsBatter + runsExtras;
  const newTotalRuns = innings.totalRuns + totalRunsAdded;
  const newWickets = innings.wickets + (isWicket ? 1 : 0);
  const newLegalBalls = innings.legalBalls + (isLegalDelivery ? 1 : 0);

  activePartnership.runs += totalRunsAdded;

  if (isWicket) {
    activePartnership.isActive = false;
    fallOfWickets.push({
      id: `${innings.id}-fow-${newWickets}`,
      wicketNumber: newWickets,
      scoreAtFall: newTotalRuns,
      overAtFall: `${Math.floor(newLegalBalls / 6)}.${newLegalBalls % 6}`,
      dismissedPlayerId: dismissedPlayerId!,
      dismissedPlayerName: striker.fullName,
    });
  }

  const commentary = generateDeliveryCommentary({
    overNumber,
    ballInOver,
    bowler,
    striker,
    fielder,
    keeper,
    runsBatter,
    runsExtras,
    extraType,
    isBoundaryFour,
    isBoundarySix,
    isWicket,
    wicketType,
    isFreeHit: innings.freeHitNext,
    rng,
  });

  const delivery: DeliveryRecord = {
    id: `${innings.id}-del-${sequenceNumber}`,
    matchId,
    inningsId: innings.id,
    sequenceNumber,
    overNumber,
    ballInOver,
    isLegalDelivery,
    strikerId,
    nonStrikerId,
    bowlerId: currentBowlerId,
    runsBatter,
    runsExtras,
    extraType,
    isBoundaryFour,
    isBoundarySix,
    isWicket,
    wicketType,
    dismissedPlayerId,
    fielderId,
    commentary,
    idempotencyKey,
    createdAt: new Date().toISOString(),
  };

  deliveries.push(delivery);

  // Check innings completion
  const targetReached =
    innings.targetRuns !== null && newTotalRuns >= innings.targetRuns;
  const allOut = newWickets >= 10;
  const oversFinished = newLegalBalls >= maxBalls;
  const inningsCompletedNow = targetReached || allOut || oversFinished;

  // Check maiden over if this legal delivery completed an over
  const overCompleted = isLegalDelivery && newLegalBalls % 6 === 0;
  if (overCompleted) {
    const overDeliveries = deliveries.filter(
      (d) => d.overNumber === overNumber && d.bowlerId === currentBowlerId
    );
    const concededInOver = overDeliveries.reduce(
      (sum, d) =>
        sum +
        d.runsBatter +
        (d.extraType === "WIDE" || d.extraType === "NO_BALL" ? d.runsExtras : 0),
      0
    );
    const hasIllegal = overDeliveries.some((d) => !d.isLegalDelivery);
    if (concededInOver === 0 && !hasIllegal && overDeliveries.length === 6) {
      bowlerEntry.maidens += 1;
    }
  }

  // Bring in next batter if wicket fell and innings continues
  let nextStrikerId: string | null = strikerId;
  let nextNonStrikerId: string | null = nonStrikerId;

  if (isWicket && !inningsCompletedNow) {
    const usedIds = new Set(batters.map((b) => b.playerId));
    const incoming = battingXI.find((p) => !usedIds.has(p.id));
    if (incoming) {
      ensureBatter(incoming.id, batters.length + 1);
      nextStrikerId = incoming.id;
      partnerships.push({
        id: `${innings.id}-p-${newWickets + 1}`,
        wicketNumber: newWickets + 1,
        batter1Id: incoming.id,
        batter1Name: incoming.fullName,
        batter2Id: nonStrikerId,
        batter2Name: playersMap.get(nonStrikerId)!.fullName,
        runs: 0,
        balls: 0,
        isActive: true,
      });
    }
  }

  // Strike rotation for odd runs (excluding a simple 1-run wide)
  const effectiveSwapRuns =
    extraType === "WIDE" ? Math.max(0, runsExtras - 1) : runsBatter + (extraType === "BYE" || extraType === "LEG_BYE" ? runsExtras : 0);

  if (!inningsCompletedNow && effectiveSwapRuns % 2 === 1 && nextStrikerId && nextNonStrikerId) {
    const tmp = nextStrikerId;
    nextStrikerId = nextNonStrikerId;
    nextNonStrikerId = tmp;
  }

  // End of over: swap strike & pick next bowler
  let nextBowlerId: string | null = currentBowlerId;
  if (!inningsCompletedNow && overCompleted && nextStrikerId && nextNonStrikerId) {
    const tmp = nextStrikerId;
    nextStrikerId = nextNonStrikerId;
    nextNonStrikerId = tmp;

    nextBowlerId = selectNextBowler({
      bowlingXI,
      bowlingFigures: bowlers,
      previousBowlerId: currentBowlerId,
      completedOvers: Math.floor(newLegalBalls / 6),
      tactics: bowlingTactics,
    }).id;
    ensureBowler(nextBowlerId);
  }

  const updatedInnings: InningsState = {
    ...innings,
    totalRuns: newTotalRuns,
    wickets: newWickets,
    legalBalls: newLegalBalls,
    extrasWides: innings.extrasWides + (extraType === "WIDE" ? runsExtras : 0),
    extrasNoballs: innings.extrasNoballs + (extraType === "NO_BALL" ? runsExtras : 0),
    extrasByes: innings.extrasByes + (extraType === "BYE" ? runsExtras : 0),
    extrasLegbyes: innings.extrasLegbyes + (extraType === "LEG_BYE" ? runsExtras : 0),
    strikerId: inningsCompletedNow ? null : nextStrikerId,
    nonStrikerId: inningsCompletedNow ? null : nextNonStrikerId,
    currentBowlerId: inningsCompletedNow ? null : nextBowlerId,
    freeHitNext: inningsCompletedNow ? false : nextFreeHit,
    isCompleted: inningsCompletedNow,
    batters,
    bowlers,
    partnerships,
    fallOfWickets,
    deliveries,
  };

  return {
    delivery,
    updatedInnings,
    inningsCompletedNow,
  };
}
