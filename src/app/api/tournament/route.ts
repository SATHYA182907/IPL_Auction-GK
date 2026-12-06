import { NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";

export async function GET() {
  const store = getStore();
  const tournament = store.getTournament();
  const franchises = store.listFranchises();
  const fixtures = store.listFixtures();
  const standings = store.getStandings();

  const completed = fixtures.filter(
    (f) => f.status === "COMPLETED" || f.status === "NO_RESULT"
  ).length;
  const liveMatch =
    fixtures.find((f) => f.status === "LIVE" || f.status === "INNINGS_BREAK" || f.status === "PAUSED") ??
    null;
  const nextFixture =
    fixtures.find(
      (f) =>
        f.status === "SCHEDULED" ||
        f.status === "PRE_MATCH" ||
        f.status === "PROPOSED"
    ) ?? null;

  return NextResponse.json({
    tournament,
    franchises,
    standings,
    summary: {
      totalMatches: fixtures.length,
      completedMatches: completed,
      remainingMatches: fixtures.length - completed,
      liveMatch,
      nextFixture,
    },
  });
}
