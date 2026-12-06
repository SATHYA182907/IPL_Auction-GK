import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";
import { assertFranchiseOwnership, requireApiUser } from "@/lib/auth/session";
import { tacticsSchema } from "@/lib/validation/schemas";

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

  const ownershipErr = assertFranchiseOwnership(user, franchiseId);
  if (ownershipErr) return ownershipErr;

  const tactics = getStore().getTactics(franchiseId, fixtureId);
  return NextResponse.json({ tactics });
}

export async function PUT(req: NextRequest) {
  const { user, errorResponse } = await requireApiUser([
    "ADMIN",
    "FRANCHISE_OWNER",
  ]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = tacticsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid tactics payload." },
        { status: 400 }
      );
    }

    const ownershipErr = assertFranchiseOwnership(user, parsed.data.franchiseId);
    if (ownershipErr) return ownershipErr;

    const saved = getStore().saveTactics({
      ...parsed.data,
      actorUserId: user.id,
    });
    return NextResponse.json({ tactics: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save tactics." },
      { status: 400 }
    );
  }
}
