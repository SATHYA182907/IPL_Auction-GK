import type { Venue } from "@/types/cricket";

export type MatchPhase = "POWERPLAY" | "MIDDLE" | "DEATH";

export interface EnvironmentModifiers {
  paceHelp: number;      // > 1 favors pacers
  spinHelp: number;      // > 1 favors spinners
  boundaryEase: number;  // > 1 favors boundaries (smaller ground / good bounce)
  extraRisk: number;     // dew increases wides slightly and eases batting
}

export function getMatchPhase(completedOvers: number): MatchPhase {
  if (completedOvers < 6) return "POWERPLAY";
  if (completedOvers < 15) return "MIDDLE";
  return "DEATH";
}

export function computeEnvironmentModifiers(
  venue: Venue,
  inningsNumber: 1 | 2,
  dewFactor: number
): EnvironmentModifiers {
  const effectiveDew = inningsNumber === 2 ? dewFactor : dewFactor * 0.25;
  const paceHelp = 0.8 + (venue.pitchPaceRating / 10) * 0.45 - effectiveDew * 0.12;
  const spinHelp = 0.78 + (venue.pitchSpinRating / 10) * 0.48 - effectiveDew * 0.22;
  // Shorter boundaries (< 68m) boost boundaries noticeably
  const boundaryEase =
    1 + (68 - venue.boundaryAvgMeters) * 0.018 + (venue.pitchBounce - 6.5) * 0.03 + effectiveDew * 0.08;

  return {
    paceHelp: Math.max(0.65, Math.min(1.35, paceHelp)),
    spinHelp: Math.max(0.6, Math.min(1.4, spinHelp)),
    boundaryEase: Math.max(0.8, Math.min(1.3, boundaryEase)),
    extraRisk: 1 + effectiveDew * 0.25,
  };
}
