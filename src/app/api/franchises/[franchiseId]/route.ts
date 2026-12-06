import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";
import { getSessionUser } from "@/lib/auth/session";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ franchiseId: string }> }
) {
  const { franchiseId } = await context.params;
  const store = getStore();
  const franchises = store.listFranchises();
  const franchise = franchises.find(
    (f) => f.id === franchiseId || f.code.toLowerCase() === franchiseId.toLowerCase()
  );
  if (!franchise) {
    return NextResponse.json({ error: "Franchise not found." }, { status: 404 });
  }

  const user = await getSessionUser();
  const squad = store.getSquadForFranchise(franchise.id);
  const playingXI = store.getPlayingXI(franchise.id);
  const fixtures = store
    .listFixtures()
    .filter(
      (fx) =>
        fx.homeFranchiseId === franchise.id || fx.awayFranchiseId === franchise.id
    );

  // Tactics are confidential to owner or admin
  const canViewTactics =
    user && (user.role === "ADMIN" || user.franchiseId === franchise.id);
  const tactics = canViewTactics ? store.getTactics(franchise.id) : null;

  return NextResponse.json({
    franchise,
    squad,
    playingXI,
    tactics,
    fixtures,
  });
}
