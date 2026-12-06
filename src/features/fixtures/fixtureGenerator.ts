import type { Franchise, MatchStage } from "@/types/cricket";

export interface GeneratedFixtureSpec {
  matchNumber: number;
  stage: MatchStage;
  homeCode: string | null;
  awayCode: string | null;
}

export interface GroupScheduleConfig {
  groupA: string[];
  groupB: string[];
  repeatPairs: Array<[string, string]>;
}

/**
 * Generates the exact 74-match IPL 10-franchise tournament schedule:
 * - 5 teams in Group A, 5 teams in Group B
 * - Each team plays intra-group opponents TWICE (1 Home, 1 Away = 8 matches)
 * - Each team plays its designated cross-group repeat pair TWICE (1 Home, 1 Away = 2 matches)
 * - Each team plays the other 4 cross-group teams ONCE (2 Home, 2 Away = 4 matches)
 * Total = 14 league matches per team (7 Home, 7 Away) = 70 league matches.
 * Plus 4 playoff matches (#71 Qualifier 1, #72 Eliminator, #73 Qualifier 2, #74 Final).
 */
export function generateIPL74Schedule(
  config: GroupScheduleConfig
): GeneratedFixtureSpec[] {
  const { groupA, groupB, repeatPairs } = config;
  if (groupA.length !== 5 || groupB.length !== 5) {
    throw new Error("Group A and Group B must each contain exactly 5 franchises");
  }
  if (repeatPairs.length !== 5) {
    throw new Error("Exactly 5 cross-group repeat pairs are required");
  }

  const allCodes = new Set([...groupA, ...groupB]);
  if (allCodes.size !== 10) {
    throw new Error("Groups must cover 10 distinct franchises");
  }

  const matches: Array<{ homeCode: string; awayCode: string }> = [];

  // 1. Intra-group double round robin (10 pairs per group * 2 = 20 matches per group = 40 matches)
  for (const group of [groupA, groupB]) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        matches.push({ homeCode: group[i], awayCode: group[j] });
        matches.push({ homeCode: group[j], awayCode: group[i] });
      }
    }
  }

  // 2. Cross-group repeat pairs (5 pairs * 2 = 10 matches)
  const repeatSet = new Set<string>();
  for (const [a, b] of repeatPairs) {
    const inA = groupA.includes(a) ? a : groupA.includes(b) ? b : null;
    const inB = groupB.includes(b) ? b : groupB.includes(a) ? a : null;
    if (!inA || !inB) {
      throw new Error(`Invalid repeat pair [${a}, ${b}]: must span Group A and Group B`);
    }
    repeatSet.add(`${inA}:${inB}`);
    matches.push({ homeCode: inA, awayCode: inB });
    matches.push({ homeCode: inB, awayCode: inA });
  }

  // 3. Remaining cross-group singletons (20 matches: 5x5 - 5 repeat pairs = 20)
  // Balanced 2 Home / 2 Away per team using modular offset (k = 1,2 -> A hosts; k = 3,4 -> B hosts)
  // Align groupA & groupB order according to repeatPairs so index i of A pairs with index i of B
  const orderedA = repeatPairs.map(([a, b]) => (groupA.includes(a) ? a : b));
  const orderedB = repeatPairs.map(([a, b]) => (groupB.includes(b) ? b : a));

  for (let i = 0; i < 5; i++) {
    for (let offset = 1; offset <= 4; offset++) {
      const j = (i + offset) % 5;
      if (offset <= 2) {
        matches.push({ homeCode: orderedA[i], awayCode: orderedB[j] });
      } else {
        matches.push({ homeCode: orderedB[j], awayCode: orderedA[i] });
      }
    }
  }

  // Interleave matches across rounds to minimize back-to-back games for any franchise
  const interleaved: Array<{ homeCode: string; awayCode: string }> = [];
  const pool = [...matches];
  const lastPlayedRound = new Map<string, number>();

  let round = 0;
  while (pool.length > 0) {
    round++;
    let bestIdx = 0;
    let bestScore = -999;

    for (let idx = 0; idx < pool.length; idx++) {
      const m = pool[idx];
      const gapHome = round - (lastPlayedRound.get(m.homeCode) ?? -5);
      const gapAway = round - (lastPlayedRound.get(m.awayCode) ?? -5);
      const score = Math.min(gapHome, gapAway) * 10 + (gapHome + gapAway);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    }

    const [chosen] = pool.splice(bestIdx, 1);
    interleaved.push(chosen);
    lastPlayedRound.set(chosen.homeCode, round);
    lastPlayedRound.set(chosen.awayCode, round);
  }

  const result: GeneratedFixtureSpec[] = interleaved.map((m, idx) => ({
    matchNumber: idx + 1,
    stage: "LEAGUE",
    homeCode: m.homeCode,
    awayCode: m.awayCode,
  }));

  // 4. Playoff matches (#71–#74)
  result.push(
    { matchNumber: 71, stage: "QUALIFIER_1", homeCode: null, awayCode: null },
    { matchNumber: 72, stage: "ELIMINATOR", homeCode: null, awayCode: null },
    { matchNumber: 73, stage: "QUALIFIER_2", homeCode: null, awayCode: null },
    { matchNumber: 74, stage: "FINAL", homeCode: null, awayCode: null }
  );

  return result;
}

export function validateScheduleInvariants(
  fixtures: GeneratedFixtureSpec[],
  franchises: Pick<Franchise, "code">[]
): {
  valid: boolean;
  totalMatches: number;
  leagueMatches: number;
  perTeamCounts: Record<string, { total: number; home: number; away: number }>;
} {
  const counts: Record<string, { total: number; home: number; away: number }> = {};
  for (const f of franchises) {
    counts[f.code] = { total: 0, home: 0, away: 0 };
  }

  let leagueMatches = 0;
  for (const fx of fixtures) {
    if (fx.stage === "LEAGUE" && fx.homeCode && fx.awayCode) {
      leagueMatches++;
      counts[fx.homeCode].total++;
      counts[fx.homeCode].home++;
      counts[fx.awayCode].total++;
      counts[fx.awayCode].away++;
    }
  }

  const allFourteen = Object.values(counts).every(
    (c) => c.total === 14 && c.home === 7 && c.away === 7
  );

  return {
    valid: fixtures.length === 74 && leagueMatches === 70 && allFourteen,
    totalMatches: fixtures.length,
    leagueMatches,
    perTeamCounts: counts,
  };
}
