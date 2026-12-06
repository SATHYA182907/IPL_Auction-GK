import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";
import { requireApiUser } from "@/lib/auth/session";
import { scheduleFixtureSchema } from "@/lib/validation/schemas";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ fixtureId: string }> }
) {
  const { user, errorResponse } = await requireApiUser([
    "ADMIN",
    "FRANCHISE_OWNER",
  ]);
  if (errorResponse) return errorResponse;

  try {
    const { fixtureId } = await context.params;
    const body = await req.json();
    const parsed = scheduleFixtureSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid scheduling payload." },
        { status: 400 }
      );
    }

    const store = getStore();
    store.updateFixtureScheduling({
      fixtureId,
      actor: user,
      action: parsed.data.action,
      scheduledAt: parsed.data.scheduledAt,
      hostUserId: parsed.data.hostUserId,
      venueId: parsed.data.venueId,
    });

    const updated = store.listFixtures().find((f) => f.id === fixtureId);
    return NextResponse.json({ fixture: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Scheduling update failed." },
      { status: 403 }
    );
  }
}
