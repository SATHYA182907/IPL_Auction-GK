import type { FieldingStance, Player } from "@/types/cricket";
import type { SeededRng } from "@/engine/core/prng";

export interface FieldingOutcomeModifiers {
  boundarySaveProb: number;
  catchSuccessProb: number;
  runOutRisk: number;
}

export function computeFieldingModifiers(
  fieldingXI: Player[],
  stance: FieldingStance
): FieldingOutcomeModifiers {
  const avgFielding =
    fieldingXI.reduce((sum, p) => sum + p.fieldingRating, 0) /
    Math.max(1, fieldingXI.length);

  let boundarySaveProb = 0.06 + (avgFielding - 70) * 0.002;
  let catchSuccessProb = 0.84 + (avgFielding - 70) * 0.003;
  let runOutRisk = 0.0045 + (avgFielding - 70) * 0.0001;

  if (stance === "BOUNDARY_PROTECTION" || stance === "DEFENSIVE") {
    boundarySaveProb += 0.05;
  } else if (stance === "AGGRESSIVE") {
    catchSuccessProb += 0.03;
    runOutRisk += 0.002;
    boundarySaveProb -= 0.02;
  }

  return {
    boundarySaveProb: Math.max(0.02, Math.min(0.18, boundarySaveProb)),
    catchSuccessProb: Math.max(0.7, Math.min(0.96, catchSuccessProb)),
    runOutRisk: Math.max(0.002, Math.min(0.014, runOutRisk)),
  };
}

export function pickFielder(
  fieldingXI: Player[],
  bowlerId: string,
  rng: SeededRng
): Player {
  const candidates = fieldingXI.filter((p) => p.id !== bowlerId);
  const pool = candidates.length > 0 ? candidates : fieldingXI;
  const idx = Math.floor(rng.next() * pool.length);
  return pool[idx];
}
