import type { BowlingFigure, Player, TeamTactics } from "@/types/cricket";
import type { MatchPhase } from "@/engine/pitch/venueModifiers";
import { isSpinBowler } from "@/engine/batting/battingModel";

/**
 * Selects the next bowler obeying T20 rules:
 * - Cannot bowl consecutive overs
 * - Max 4 overs (24 legal balls) per bowler in 20 overs
 * - Uses tactical rotation & phase suitability (pace in powerplay/death, spin in middle)
 */
export function selectNextBowler(params: {
  bowlingXI: Player[];
  bowlingFigures: BowlingFigure[];
  previousBowlerId: string | null;
  completedOvers: number;
  tactics: TeamTactics;
}): Player {
  const { bowlingXI, bowlingFigures, previousBowlerId, completedOvers, tactics } = params;
  const phase =
    completedOvers < 6 ? "POWERPLAY" : completedOvers < 15 ? "MIDDLE" : "DEATH";

  const ballsMap = new Map<string, number>();
  for (const fig of bowlingFigures) {
    ballsMap.set(fig.playerId, fig.legalBalls);
  }

  const eligible = bowlingXI.filter((p) => {
    const balls = ballsMap.get(p.id) ?? 0;
    return p.id !== previousBowlerId && balls < 24 && p.role !== "WICKET_KEEPER";
  });

  const pool =
    eligible.length > 0
      ? eligible
      : bowlingXI.filter((p) => p.id !== previousBowlerId && (ballsMap.get(p.id) ?? 0) < 24);

  const candidates = pool.length > 0 ? pool : bowlingXI;

  // Score each candidate for this phase
  const scored = candidates.map((p) => {
    const spinner = isSpinBowler(p.bowlingStyle);
    const ballsBowled = ballsMap.get(p.id) ?? 0;
    let score = p.bowlingRating * 1.4;

    if (p.role === "BOWLER") score += 18;
    else if (p.role === "ALL_ROUNDER") score += 10;
    else score -= 35;

    if (phase === "POWERPLAY") {
      score += spinner ? -8 : 14;
      if (tactics.newBallPriority === "SWING_STRIKE" && !spinner) score += 8;
    } else if (phase === "MIDDLE") {
      score += spinner ? 16 : 2;
      if (tactics.spinStrategy === "ATTACK_SPIN" && spinner) score += 10;
    } else {
      score += spinner ? -6 : 16;
      score += (p.deathSkill - 65) * 0.4;
      if (tactics.deathBowlingPriority === "YORKER_PACE" && !spinner) score += 8;
    }

    // Prefer bowlers in tactical rotation order if configured
    const rotIdx = tactics.bowlingRotation.indexOf(p.id);
    if (rotIdx >= 0) {
      score += 12 - rotIdx;
    }

    // Slight preference to spread overs sensibly before death
    if (completedOvers < 15 && ballsBowled >= 18) {
      score -= 16;
    }

    return { player: p, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].player;
}

export function computeBowlingThreat(params: {
  bowler: Player;
  phase: MatchPhase;
  paceHelp: number;
  spinHelp: number;
  tactics: TeamTactics;
}): { wicketThreat: number; controlFactor: number; extraRate: number } {
  const { bowler, phase, paceHelp, spinHelp, tactics } = params;
  const spinner = isSpinBowler(bowler.bowlingStyle);
  const envBoost = spinner ? spinHelp : paceHelp;

  let baseSkill = bowler.bowlingRating / 76;
  if (phase === "DEATH") {
    baseSkill = (bowler.bowlingRating * 0.65 + bowler.deathSkill * 0.35) / 76;
  }

  let stanceControl = 1.0;
  let stanceWicket = 1.0;
  if (tactics.fieldingStance === "AGGRESSIVE") {
    stanceWicket = 1.12;
    stanceControl = 0.94;
  } else if (tactics.fieldingStance === "DEFENSIVE" || tactics.fieldingStance === "BOUNDARY_PROTECTION") {
    stanceWicket = 0.92;
    stanceControl = 1.12;
  }

  return {
    wicketThreat: baseSkill * envBoost * stanceWicket,
    controlFactor: baseSkill * envBoost * stanceControl,
    extraRate: Math.max(0.015, 0.048 - (bowler.bowlingRating - 60) * 0.0005),
  };
}
