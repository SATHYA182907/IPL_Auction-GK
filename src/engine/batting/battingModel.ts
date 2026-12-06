import type { Player, TeamTactics } from "@/types/cricket";
import type { MatchPhase } from "@/engine/pitch/venueModifiers";

export interface BattingIntent {
  aggressionMultiplier: number;
  wicketRiskMultiplier: number;
  boundaryBoost: number;
  rotationBoost: number;
}

export function isSpinBowler(bowlingStyle: string): boolean {
  const lower = bowlingStyle.toLowerCase();
  return (
    lower.includes("spin") ||
    lower.includes("break") ||
    lower.includes("orthodox") ||
    lower.includes("chinaman")
  );
}

export function computeBattingIntent(params: {
  batter: Player;
  bowler: Player;
  phase: MatchPhase;
  tactics: TeamTactics;
  wicketsDown: number;
  requiredRunRate: number | null;
  currentRunRate: number;
  isFreeHit: boolean;
}): BattingIntent {
  const {
    batter,
    bowler,
    phase,
    tactics,
    wicketsDown,
    requiredRunRate,
    currentRunRate,
    isFreeHit,
  } = params;

  let aggression = 1.0;
  let risk = 1.0;

  // Phase tactical preference
  if (phase === "POWERPLAY") {
    if (tactics.powerplayApproach === "CONSERVATIVE") {
      aggression *= 0.86;
      risk *= 0.82;
    } else if (tactics.powerplayApproach === "AGGRESSIVE") {
      aggression *= 1.15;
      risk *= 1.14;
    } else if (tactics.powerplayApproach === "ULTRA_ATTACK") {
      aggression *= 1.28;
      risk *= 1.28;
    }
  } else if (phase === "MIDDLE") {
    if (tactics.middleApproach === "ANCHOR") {
      aggression *= 0.88;
      risk *= 0.8;
    } else if (tactics.middleApproach === "PRESSURE_SPIN") {
      aggression *= 1.05;
      risk *= 1.03;
    } else if (tactics.middleApproach === "ACCELERATE") {
      aggression *= 1.18;
      risk *= 1.18;
    }
  } else {
    if (tactics.deathApproach === "CONSOLIDATE") {
      aggression *= 0.94;
      risk *= 0.88;
    } else if (tactics.deathApproach === "ACCELERATE") {
      aggression *= 1.24;
      risk *= 1.2;
    } else if (tactics.deathApproach === "ALL_OUT") {
      aggression *= 1.4;
      risk *= 1.38;
    }
  }

  // Risk tolerance slider (0..100, neutral = 50)
  const riskDelta = (tactics.riskTolerance - 50) / 250;
  aggression *= 1 + riskDelta;
  risk *= 1 + riskDelta * 1.15;

  // Wicket collapse caution
  if (wicketsDown >= 6 && phase !== "DEATH") {
    aggression *= 0.82;
    risk *= 0.85;
  } else if (wicketsDown >= 4 && phase === "POWERPLAY") {
    aggression *= 0.88;
  }

  // Chase pressure adjustment
  if (requiredRunRate !== null) {
    const gap = requiredRunRate - currentRunRate;
    if (gap > 3.5) {
      aggression *= 1.24;
      risk *= 1.26;
    } else if (gap > 1.5) {
      aggression *= 1.12;
      risk *= 1.12;
    } else if (gap < -2.0 && wicketsDown < 5) {
      aggression *= 0.92;
      risk *= 0.84;
    }
  }

  // Free hit boosts swing-for-the-fences with near-zero wicket risk (only run-out possible)
  if (isFreeHit) {
    aggression *= 1.38;
    risk *= 0.25;
  }

  // Skill vs bowler type matchup
  const spinner = isSpinBowler(bowler.bowlingStyle);
  const batterMatchupSkill = spinner ? batter.spinSkill : batter.paceSkill;
  const phaseSkill =
    phase === "POWERPLAY"
      ? batter.powerplaySkill
      : phase === "DEATH"
      ? batter.deathSkill
      : batter.battingRating;

  const skillFactor =
    (batter.battingRating * 0.45 + batterMatchupSkill * 0.3 + phaseSkill * 0.25) / 78;

  return {
    aggressionMultiplier: aggression,
    wicketRiskMultiplier: Math.max(0.45, risk / Math.max(0.75, skillFactor * 0.96)),
    boundaryBoost: Math.max(0.7, Math.min(1.55, aggression * skillFactor)),
    rotationBoost: Math.max(0.75, Math.min(1.35, 0.95 + (batter.battingRating - 65) / 140)),
  };
}
