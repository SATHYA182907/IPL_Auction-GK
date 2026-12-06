import React, { Suspense } from "react";
import { getSessionUser } from "@/lib/auth/session";
import { getStore } from "@/lib/database/localStore";
import { PlayingXIClient } from "@/components/franchise/PlayingXIClient";

export const dynamic = "force-dynamic";

export default async function PlayingXIPage({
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
  const initialXI = store.getPlayingXI(targetFranchise.id);
  const canEdit = Boolean(
    user &&
      (user.role === "ADMIN" ||
        (user.role === "FRANCHISE_OWNER" &&
          user.franchiseId === targetFranchise.id))
  );

  return (
    <Suspense fallback={null}>
      <PlayingXIClient
        franchise={targetFranchise}
        allFranchises={allFranchises}
        squad={squad}
        initialXI={initialXI}
        canEdit={canEdit}
      />
    </Suspense>
  );
}
