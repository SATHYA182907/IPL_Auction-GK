import React from "react";
import { getSessionUser } from "@/lib/auth/session";
import { getStore } from "@/lib/database/localStore";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  const store = getStore();
  const tournament = store.getTournament();
  const franchises = store.listFranchises();
  const standings = store.getStandings();
  const awards = store.getAwards();
  const fixtures = store.listFixtures();

  const completedCount = fixtures.filter(
    (f) => f.status === "COMPLETED" || f.status === "NO_RESULT"
  ).length;
  const liveMatch =
    fixtures.find(
      (f) =>
        f.status === "LIVE" ||
        f.status === "INNINGS_BREAK" ||
        f.status === "PAUSED"
    ) ?? null;
  const nextFixture =
    fixtures.find(
      (f) =>
        f.status === "SCHEDULED" ||
        f.status === "PRE_MATCH" ||
        f.status === "PROPOSED"
    ) ?? null;

  return (
    <DashboardClient
      user={user}
      tournament={tournament}
      franchises={franchises}
      standings={standings}
      awards={awards}
      liveMatch={liveMatch}
      nextFixture={nextFixture}
      completedCount={completedCount}
      totalCount={fixtures.length}
    />
  );
}
