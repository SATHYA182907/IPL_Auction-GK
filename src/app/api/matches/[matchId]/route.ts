import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ matchId: string }> }
) {
  try {
    const { matchId } = await context.params;
    const snapshot = getStore().getMatchSnapshot(matchId);
    return NextResponse.json(snapshot);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Match not found." },
      { status: 404 }
    );
  }
}
