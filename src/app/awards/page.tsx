import React from "react";
import { getStore } from "@/lib/database/localStore";
import { AwardsClient } from "@/components/awards/AwardsClient";

export const dynamic = "force-dynamic";

export default async function AwardsPage() {
  const store = getStore();
  const awards = store.getAwards();
  const tournament = store.getTournament();

  return (
    <AwardsClient awards={awards} seasonLabel={tournament.seasonLabel} />
  );
}
