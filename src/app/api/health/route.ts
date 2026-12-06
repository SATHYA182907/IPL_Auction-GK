import { NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";

export async function GET() {
  const store = getStore();
  const tournament = store.getTournament();
  return NextResponse.json({
    ok: true,
    tournament: tournament.name,
    timestamp: new Date().toISOString(),
  });
}
