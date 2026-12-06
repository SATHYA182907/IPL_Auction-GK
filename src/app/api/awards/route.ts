import { NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";

export async function GET() {
  const store = getStore();
  return NextResponse.json({
    awards: store.getAwards(),
    tournament: store.getTournament(),
  });
}
