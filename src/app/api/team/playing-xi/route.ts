import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";
import { assertFranchiseOwnership, requireApiUser } from "@/lib/auth/session";
import { playingXISchema } from "@/lib/validation/schemas";

export async function GET(req: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const franchiseId =
    req.nextUrl.searchParams.get("franchiseId") || user.franchiseId;
  const fixtureId = req.nextUrl.searchParams.get("fixtureId");

  if (!franchiseId) {
    return NextResponse.json(
      { error: "franchiseId is required." },
      { status: 400 }
    );
  }

  const store = getStore();
  const squad = store.getSquadForFranchise(franchiseId);
  const playingXI = store.getPlayingXI(franchiseId, fixtureId);

  if (
    playingXI &&
    playingXI.status !== "LOCKED" &&
    user.role !== "ADMIN" &&
    user.franchiseId !== franchiseId
  ) {
    return NextResponse.json(
      { error: "Draft Playing XIs are private to the franchise owner." },
      { status: 403 }
    );
  }

  return NextResponse.json({ squad, playingXI });
}

export async function PUT(req: NextRequest) {
  const { user, errorResponse } = await requireApiUser([
    "ADMIN",
    "FRANCHISE_OWNER",
  ]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = playingXISchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid Playing XI payload." },
        { status: 400 }
      );
    }

    const ownershipErr = assertFranchiseOwnership(user, parsed.data.franchiseId);
    if (ownershipErr) return ownershipErr;

    const saved = getStore().savePlayingXI({
      ...parsed.data,
      actorUserId: user.id,
    });
    return NextResponse.json({ playingXI: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save Playing XI." },
      { status: 400 }
    );
  }
}
