import React from "react";
import { getStore } from "@/lib/database/localStore";
import { StandingsClient } from "@/components/standings/StandingsClient";

export const dynamic = "force-dynamic";

export default async function StandingsPage() {
  const store = getStore();
  const standings = store.getStandings();
  const tournament = store.getTournament();

  return (
    <StandingsClient
      standings={standings}
      seasonLabel={tournament.seasonLabel}
    />
  );
}
