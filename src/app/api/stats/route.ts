import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";

export async function GET(req: NextRequest) {
  const store = getStore();
  const playerId = req.nextUrl.searchParams.get("playerId");
  if (playerId) {
    const profile = store.getPlayerById(playerId);
    if (!profile) {
      return NextResponse.json({ error: "Player not found." }, { status: 404 });
    }
    return NextResponse.json(profile);
  }

  return NextResponse.json({
    stats: store.getPlayerTournamentStats(),
    franchises: store.listFranchises(),
  });
}
