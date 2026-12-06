import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";
import { recoverSchema } from "@/lib/validation/schemas";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = recoverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const store = getStore();
    if (parsed.data.token && parsed.data.newPassword) {
      const ok = store.resetPassword(parsed.data.token, parsed.data.newPassword);
      if (!ok) {
        return NextResponse.json(
          { error: "Reset token is invalid or expired." },
          { status: 400 }
        );
      }
      return NextResponse.json({ reset: true });
    }

    if (parsed.data.email) {
      const { resetToken } = store.requestPasswordRecovery(parsed.data.email);
      // In local development mode, surface token in non-production for easy testing
      return NextResponse.json({
        sent: true,
        devResetToken: process.env.NODE_ENV !== "production" ? resetToken : undefined,
      });
    }

    return NextResponse.json({ error: "Email or token required." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Password recovery failed." },
      { status: 500 }
    );
  }
}
