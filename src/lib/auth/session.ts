import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { signSessionToken, verifySessionToken } from "./crypto";
import { getStore } from "@/lib/database/localStore";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { AppUser, UserRole } from "@/types/cricket";

export const SESSION_COOKIE_NAME = "vipl_session";

export async function getSessionUser(): Promise<AppUser | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      if (data.user?.email) {
        const users = getStore().listUsers();
        const found = users.find(
          (u) => u.email.toLowerCase() === data.user!.email!.toLowerCase()
        );
        if (found) return found;
      }
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  return getStore().getUserById(payload.userId);
}

export function attachSessionCookie(res: NextResponse, userId: string): NextResponse {
  const token = signSessionToken(userId);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure:
      process.env.NODE_ENV === "production" &&
      Boolean(process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://")),
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export async function requireApiUser(allowedRoles?: UserRole[]): Promise<
  | { user: AppUser; errorResponse?: never }
  | { user?: never; errorResponse: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      errorResponse: NextResponse.json(
        { error: `Forbidden: requires role ${allowedRoles.join(" or ")}.` },
        { status: 403 }
      ),
    };
  }
  return { user };
}

export function assertFranchiseOwnership(
  user: AppUser,
  franchiseId: string
): NextResponse | null {
  if (user.role === "ADMIN") return null;
  if (user.role === "FRANCHISE_OWNER" && user.franchiseId === franchiseId) {
    return null;
  }
  return NextResponse.json(
    {
      error:
        "Forbidden: you do not own this franchise and cannot modify its Playing XI or tactics.",
    },
    { status: 403 }
  );
}
