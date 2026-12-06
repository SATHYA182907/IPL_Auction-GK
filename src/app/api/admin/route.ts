import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";
import { requireApiUser } from "@/lib/auth/session";
import {
  createInvitationSchema,
  createPlayerSchema,
} from "@/lib/validation/schemas";

export async function GET() {
  const { errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const store = getStore();
  return NextResponse.json({
    tournament: store.getTournament(),
    franchises: store.listFranchises(),
    users: store.listUsers(),
    invitations: store.listInvitations(),
    auditLogs: store.listAuditLogs(60),
    fixtures: store.listFixtures(),
    venues: store.listVenues(),
  });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const store = getStore();

    if (body.kind === "INVITE") {
      const parsed = createInvitationSchema.safeParse(body.payload);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid invite payload." },
          { status: 400 }
        );
      }
      const invitation = store.createInvitation({
        email: parsed.data.email,
        role: parsed.data.role,
        franchiseId: parsed.data.franchiseId ?? null,
        createdBy: user.id,
      });
      return NextResponse.json({ invitation }, { status: 201 });
    }

    if (body.kind === "ASSIGN_OWNER") {
      const { franchiseId, userId } = body.payload ?? {};
      if (!franchiseId || !userId) {
        return NextResponse.json(
          { error: "franchiseId and userId required." },
          { status: 400 }
        );
      }
      store.assignFranchiseOwner({
        franchiseId,
        userId,
        actorUserId: user.id,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.kind === "UPDATE_TOURNAMENT") {
      const tournament = store.updateTournamentSettings({
        name: body.payload?.name,
        oversPerInnings: body.payload?.oversPerInnings,
        fixtureScheduleLocked: body.payload?.fixtureScheduleLocked,
        actorUserId: user.id,
      });
      return NextResponse.json({ tournament });
    }

    if (body.kind === "CREATE_PLAYER") {
      const parsed = createPlayerSchema.safeParse(body.payload);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid player payload." },
          { status: 400 }
        );
      }
      const player = store.addPlayerToFranchise({
        ...parsed.data,
        actorUserId: user.id,
      });
      return NextResponse.json({ player }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown admin action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Admin operation failed." },
      { status: 400 }
    );
  }
}
