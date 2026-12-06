import React from "react";
import { getSessionUser } from "@/lib/auth/session";
import { getStore } from "@/lib/database/localStore";
import { FixturesClient } from "@/components/fixtures/FixturesClient";

export const dynamic = "force-dynamic";

export default async function FixturesPage() {
  const user = await getSessionUser();
  const store = getStore();
  const fixtures = store.listFixtures();
  const franchises = store.listFranchises();
  const venues = store.listVenues();
  const hosts = store
    .listUsers()
    .filter((u) => u.role === "MATCH_HOST" || u.role === "ADMIN");

  return (
    <FixturesClient
      initialFixtures={fixtures}
      franchises={franchises}
      venues={venues}
      hosts={hosts}
      user={user}
    />
  );
}
