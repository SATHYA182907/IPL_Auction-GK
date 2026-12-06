import type { SquadPlayer } from "@/types/cricket";

export interface XIValidationInput {
  squad: SquadPlayer[];
  playerIds: string[];
  captainId: string;
  wicketkeeperId: string;
  battingOrder: string[];
  maxOverseas?: number;
}

export interface XIValidationResult {
  valid: boolean;
  errors: string[];
  overseasCount: number;
  bowlingOptionsCount: number;
}

export function validatePlayingXI(input: XIValidationInput): XIValidationResult {
  const {
    squad,
    playerIds,
    captainId,
    wicketkeeperId,
    battingOrder,
    maxOverseas = 4,
  } = input;

  const errors: string[] = [];
  const squadMap = new Map(squad.map((p) => [p.id, p]));

  const uniquePlayers = Array.from(new Set(playerIds));
  if (uniquePlayers.length !== 11 || playerIds.length !== 11) {
    errors.push(`Playing XI must contain exactly 11 unique players (currently ${uniquePlayers.length}).`);
  }

  const selectedPlayers: SquadPlayer[] = [];
  for (const pid of uniquePlayers) {
    const found = squadMap.get(pid);
    if (!found) {
      errors.push(`Player ${pid} does not belong to this franchise squad.`);
    } else {
      selectedPlayers.push(found);
    }
  }

  const overseasCount = selectedPlayers.filter((p) => p.isOverseas).length;
  if (overseasCount > maxOverseas) {
    errors.push(`Maximum ${maxOverseas} overseas players allowed (selected ${overseasCount}).`);
  }

  if (!uniquePlayers.includes(captainId)) {
    errors.push("Selected Captain must be part of the Playing XI.");
  }

  if (!uniquePlayers.includes(wicketkeeperId)) {
    errors.push("Selected Wicketkeeper must be part of the Playing XI.");
  } else {
    const wk = squadMap.get(wicketkeeperId);
    if (wk && wk.role !== "WICKET_KEEPER" && wk.wicketkeepingAbility < 55) {
      errors.push(`${wk.fullName} does not have sufficient wicketkeeping ability to keep wickets.`);
    }
  }

  const uniqueOrder = Array.from(new Set(battingOrder));
  if (
    uniqueOrder.length !== 11 ||
    battingOrder.length !== 11 ||
    !uniquePlayers.every((id) => uniqueOrder.includes(id))
  ) {
    errors.push("Batting order must assign positions 1 through 11 to every selected XI player.");
  }

  const bowlingOptionsCount = selectedPlayers.filter(
    (p) => p.role === "BOWLER" || p.role === "ALL_ROUNDER" || p.bowlingRating >= 60
  ).length;
  if (bowlingOptionsCount < 5) {
    errors.push("Playing XI must include at least 5 viable bowling options (20-over spell cap).");
  }

  return {
    valid: errors.length === 0,
    errors,
    overseasCount,
    bowlingOptionsCount,
  };
}
