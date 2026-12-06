import React, { Suspense } from "react";
import { getSessionUser } from "@/lib/auth/session";
import { getStore } from "@/lib/database/localStore";
import { TacticsClient } from "@/components/franchise/TacticsClient";

export const dynamic = "force-dynamic";

export default async function TacticsPage({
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

  const canView = Boolean(
    user && (user.role === "ADMIN" || user.franchiseId === targetFranchise.id)
  );
  const canEdit = Boolean(
    user &&
      (user.role === "ADMIN" ||
        (user.role === "FRANCHISE_OWNER" &&
          user.franchiseId === targetFranchise.id))
  );

  const squad = store.getSquadForFranchise(targetFranchise.id);
  const initialTactics = canView ? store.getTactics(targetFranchise.id) : null;

  return (
    <Suspense fallback={null}>
      <TacticsClient
        franchise={targetFranchise}
        allFranchises={allFranchises}
        squad={squad}
        initialTactics={initialTactics}
        canView={canView}
        canEdit={canEdit}
      />
    </Suspense>
  );
}
