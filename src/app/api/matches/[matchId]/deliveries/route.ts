import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";
import { requireApiUser } from "@/lib/auth/session";
import { advanceDeliverySchema } from "@/lib/validation/schemas";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ matchId: string }> }
) {
  const { user, errorResponse } = await requireApiUser(["ADMIN", "MATCH_HOST"]);
  if (errorResponse) return errorResponse;

  try {
    const { matchId } = await context.params;
    const body = await req.json();
    const parsed = advanceDeliverySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid delivery request." },
        { status: 400 }
      );
    }

    const result = getStore().advanceMatchDelivery({
      matchId,
      actor: user,
      idempotencyKey: parsed.data.idempotencyKey,
      expectedVersion: parsed.data.expectedVersion,
    });

    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to simulate delivery.";
    const status = msg.startsWith("CONCURRENCY_CONFLICT")
      ? 409
      : msg.includes("authorized")
      ? 403
      : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
