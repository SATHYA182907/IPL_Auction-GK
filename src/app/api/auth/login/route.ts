import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";
import { loginSchema } from "@/lib/validation/schemas";
import { attachSessionCookie } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid email or password format." },
        { status: 400 }
      );
    }

    const user = getStore().authenticateUser(
      parsed.data.email,
      parsed.data.password
    );
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ user });
    return attachSessionCookie(res, user.id);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed." },
      { status: 500 }
    );
  }
}
