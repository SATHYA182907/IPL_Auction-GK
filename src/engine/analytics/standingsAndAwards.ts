import type { AwardEntry, PlayerTournamentStat, StandingRow } from "@/types/cricket";

/**
 * Official IPL Net Run Rate calculation.
 * Note: Under ICC/IPL playing conditions, if a team is bowled out (10 wickets) before
 * completing its 20-over quota, its full 120 balls are counted in the NRR denominator.
 */
export function calculateNRR(params: {
  runsFor: number;
  ballsFaced: number;
  runsAgainst: number;
  ballsBowled: number;
}): number {
  const { runsFor, ballsFaced, runsAgainst, ballsBowled } = params;
  const forRate = ballsFaced > 0 ? (runsFor * 6) / ballsFaced : 0;
  const againstRate = ballsBowled > 0 ? (runsAgainst * 6) / ballsBowled : 0;
  return Number((forRate - againstRate).toFixed(3));
}

export function effectiveBallsForNRR(
  legalBalls: number,
  wickets: number,
  oversPerInnings = 20
): number {
  const fullQuota = oversPerInnings * 6;
  return wickets >= 10 ? fullQuota : legalBalls;
}

export function sortStandings(rows: StandingRow[]): StandingRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.won !== a.won) return b.won - a.won;
    if (b.netRunRate !== a.netRunRate) return b.netRunRate - a.netRunRate;
    return a.name.localeCompare(b.name);
  });
}

export function computeTournamentAwards(
  stats: PlayerTournamentStat[]
): AwardEntry[] {
  const activeBatters = stats.filter((s) => s.runs > 0 || s.ballsFaced > 0);
  const activeBowlers = stats.filter((s) => s.ballsBowled > 0);

  const orangeCap = [...activeBatters].sort(
    (a, b) => b.runs - a.runs || b.highestScore - a.highestScore
  )[0];

  const purpleCap = [...activeBowlers].sort(
    (a, b) =>
      b.wickets - a.wickets ||
      a.runsConceded / Math.max(1, a.ballsBowled) -
        b.runsConceded / Math.max(1, b.ballsBowled)
  )[0];

  const mostSixes = [...activeBatters].sort(
    (a, b) => b.sixes - a.sixes || b.runs - a.runs
  )[0];

  const mostFours = [...activeBatters].sort(
    (a, b) => b.fours - a.fours || b.runs - a.runs
  )[0];

  const qualifiedSR = activeBatters.filter((s) => s.ballsFaced >= 15);
  const bestSR = [...(qualifiedSR.length > 0 ? qualifiedSR : activeBatters)].sort(
    (a, b) =>
      b.runs / Math.max(1, b.ballsFaced) - a.runs / Math.max(1, a.ballsFaced)
  )[0];

  const qualifiedEcon = activeBowlers.filter((s) => s.ballsBowled >= 12);
  const bestEcon = [...(qualifiedEcon.length > 0 ? qualifiedEcon : activeBowlers)].sort(
    (a, b) =>
      a.runsConceded / Math.max(1, a.ballsBowled) -
      b.runsConceded / Math.max(1, b.ballsBowled)
  )[0];

  const mvpLeader = [...stats]
    .filter((s) => s.mvpPoints > 0)
    .sort((a, b) => b.mvpPoints - a.mvpPoints)[0];

  const pottLeader = [...stats]
    .filter((s) => s.matches > 0)
    .sort((a, b) => b.mvpPoints - a.mvpPoints || b.runs - a.runs)[0];

  const makeEntry = (
    awardKey: string,
    awardTitle: string,
    subtitle: string,
    accent: "GOLD" | "PURPLE" | "BLUE" | "EMERALD",
    player: PlayerTournamentStat | undefined,
    metricValue: string,
    secondaryMetric: string
  ): AwardEntry => ({
    awardKey,
    awardTitle,
    subtitle,
    accent,
    playerId: player?.playerId ?? null,
    playerName: player?.fullName ?? null,
    franchiseId: player?.franchiseId ?? null,
    franchiseCode: player?.franchiseCode ?? null,
    metricValue: player ? metricValue : "—",
    secondaryMetric: player ? secondaryMetric : "Awaiting match data",
  });

  return [
    makeEntry(
      "ORANGE_CAP",
      "Orange Cap",
      "Leading Tournament Run-Scorer",
      "GOLD",
      orangeCap,
      orangeCap ? `${orangeCap.runs} Runs` : "0 Runs",
      orangeCap ? `HS ${orangeCap.highestScore} • SR ${((orangeCap.runs / Math.max(1, orangeCap.ballsFaced)) * 100).toFixed(1)}` : ""
    ),
    makeEntry(
      "PURPLE_CAP",
      "Purple Cap",
      "Leading Tournament Wicket-Taker",
      "PURPLE",
      purpleCap,
      purpleCap ? `${purpleCap.wickets} Wkts` : "0 Wkts",
      purpleCap ? `Econ ${((purpleCap.runsConceded * 6) / Math.max(1, purpleCap.ballsBowled)).toFixed(2)}` : ""
    ),
    makeEntry(
      "MVP",
      "Most Valuable Player",
      "Composite Batting, Bowling & Fielding Impact",
      "GOLD",
      mvpLeader,
      mvpLeader ? `${mvpLeader.mvpPoints.toFixed(1)} Pts` : "0 Pts",
      mvpLeader ? `${mvpLeader.runs}R • ${mvpLeader.wickets}W • ${mvpLeader.catches}C` : ""
    ),
    makeEntry(
      "PLAYER_OF_TOURNAMENT",
      "Player of the Tournament",
      "Season Standout Performer",
      "BLUE",
      pottLeader,
      pottLeader ? `${pottLeader.mvpPoints.toFixed(1)} Index` : "0 Index",
      pottLeader ? `${pottLeader.matches} Matches` : ""
    ),
    makeEntry(
      "MOST_SIXES",
      "Maximum Sixes",
      "Power Hitting Leader",
      "GOLD",
      mostSixes,
      mostSixes ? `${mostSixes.sixes} Sixes` : "0 Sixes",
      mostSixes ? `${mostSixes.runs} total runs` : ""
    ),
    makeEntry(
      "MOST_FOURS",
      "Most Fours",
      "Precision Boundary Leader",
      "BLUE",
      mostFours,
      mostFours ? `${mostFours.fours} Fours` : "0 Fours",
      mostFours ? `${mostFours.runs} total runs` : ""
    ),
    makeEntry(
      "BEST_STRIKE_RATE",
      "Super Striker",
      "Highest Batting Strike Rate (min. 15 balls)",
      "EMERALD",
      bestSR,
      bestSR ? `${((bestSR.runs / Math.max(1, bestSR.ballsFaced)) * 100).toFixed(1)} SR` : "0.0",
      bestSR ? `${bestSR.runs} runs (${bestSR.ballsFaced}b)` : ""
    ),
    makeEntry(
      "BEST_ECONOMY",
      "Best Economy",
      "Tightest Bowling Economy (min. 2 overs)",
      "PURPLE",
      bestEcon,
      bestEcon ? `${((bestEcon.runsConceded * 6) / Math.max(1, bestEcon.ballsBowled)).toFixed(2)} Econ` : "0.00",
      bestEcon ? `${bestEcon.wickets} wkts in ${Math.floor(bestEcon.ballsBowled / 6)}.${bestEcon.ballsBowled % 6} ov` : ""
    ),
  ];
}
