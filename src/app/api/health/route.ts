import { NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";

export async function GET() {
  try {
    const store = getStore();
    const tournament = store.getTournament();
    return NextResponse.json({
      ok: true,
      tournament: tournament.name,
      node: process.version,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        node: process.version,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
