import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";
import { requireApiUser } from "@/lib/auth/session";
import { matchLifecycleSchema } from "@/lib/validation/schemas";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ matchId: string }> }
) {
  const { user, errorResponse } = await requireApiUser(["ADMIN", "MATCH_HOST"]);
  if (errorResponse) return errorResponse;

  try {
    const { matchId } = await context.params;
    const body = await req.json();
    const parsed = matchLifecycleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid lifecycle action." },
        { status: 400 }
      );
    }

    const snapshot = getStore().transitionMatchLifecycle({
      matchId,
      actor: user,
      action: parsed.data.action,
      expectedVersion: parsed.data.expectedVersion,
    });

    return NextResponse.json(snapshot);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Lifecycle transition failed.";
    const status = msg.startsWith("CONCURRENCY_CONFLICT")
      ? 409
      : msg.includes("authorized")
      ? 403
      : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
