import React, { Suspense } from "react";
import { getSessionUser } from "@/lib/auth/session";
import { getStore } from "@/lib/database/localStore";
import { TeamHubClient } from "@/components/franchise/TeamHubClient";

export const dynamic = "force-dynamic";

export default async function TeamPage({
  searchParams,
}: {
  searchParams: Promise<{ franchise?: string }>;
}) {
  const params = await searchParams;
  const user = await getSessionUser();
  const store = getStore();
  const allFranchises = store.listFranchises();

  const targetFranchise =
    allFranchises.find(
      (f) => f.code.toLowerCase() === params.franchise?.toLowerCase()
    ) ??
    allFranchises.find((f) => f.id === user?.franchiseId) ??
    allFranchises[0];

  const squad = store.getSquadForFranchise(targetFranchise.id);
  const playingXI = store.getPlayingXI(targetFranchise.id);
  const standing =
    store.getStandings().find((s) => s.franchiseId === targetFranchise.id) ??
    null;
  const fixtures = store
    .listFixtures()
    .filter(
      (f) =>
        f.homeFranchiseId === targetFranchise.id ||
        f.awayFranchiseId === targetFranchise.id
    );

  const canEdit = Boolean(
    user &&
      (user.role === "ADMIN" ||
        (user.role === "FRANCHISE_OWNER" &&
          user.franchiseId === targetFranchise.id))
  );

  return (
    <Suspense fallback={null}>
      <TeamHubClient
        franchise={targetFranchise}
        allFranchises={allFranchises}
        squad={squad}
        playingXI={playingXI}
        standing={standing}
        fixtures={fixtures}
        canEdit={canEdit}
      />
    </Suspense>
  );
}
