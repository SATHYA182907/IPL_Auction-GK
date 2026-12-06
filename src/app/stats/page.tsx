import React from "react";
import { getStore } from "@/lib/database/localStore";
import { StatsClient } from "@/components/statistics/StatsClient";

export const dynamic = "force-dynamic";

export default async function StatsPage() {
  const store = getStore();
  const stats = store.getPlayerTournamentStats();
  const franchises = store.listFranchises();

  return <StatsClient stats={stats} franchises={franchises} />;
}
