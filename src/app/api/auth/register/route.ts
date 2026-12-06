import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";
import { registerSchema } from "@/lib/validation/schemas";
import { attachSessionCookie } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration input." },
        { status: 400 }
      );
    }

    const user = getStore().registerUser(parsed.data);
    const res = NextResponse.json({ user }, { status: 201 });
    return attachSessionCookie(res, user.id);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed." },
      { status: 400 }
    );
  }
}
