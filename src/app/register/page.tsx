"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { UserPlus } from "lucide-react";
import { VirtualIplLogo } from "@/components/franchise/FranchiseCrest";
import { useAuth } from "@/components/layout/Providers";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteToken, setInviteToken] = useState(
    searchParams.get("invite") || ""
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          email,
          password,
          inviteToken: inviteToken.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      await refreshUser();
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error during registration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="relative z-10 w-full max-w-md surface-elevated">
      <CardHeader className="flex-col items-start gap-2">
        <VirtualIplLogo />
        <CardTitle className="text-2xl mt-2">Create Participant Account</CardTitle>
        <p className="text-xs text-[#A9B8D0]">
          Join as a Spectator, or enter an Admin invitation token to claim a
          franchise or host role.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-3 py-2 text-xs text-[#FCA5A5]">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#A9B8D0] mb-1">
              Display Name
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your Name"
              className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A9B8D0] mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="friend@example.com"
              className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A9B8D0] mb-1">
              Password (min. 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A9B8D0] mb-1">
              Private Invitation Token (optional)
            </label>
            <input
              type="text"
              value={inviteToken}
              onChange={(e) => setInviteToken(e.target.value)}
              placeholder="Leave blank for Spectator access"
              className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <Button type="submit" variant="gold" className="w-full" disabled={loading}>
            <UserPlus className="h-4 w-4" />
            {loading ? "Creating Account..." : "Register & Enter"}
          </Button>
        </form>
        <div className="mt-4 text-center text-xs text-[#A9B8D0]">
          Already registered?{" "}
          <Link href="/login" className="text-[#3B82F6] font-semibold hover:underline">
            Sign In
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div
        className="pointer-events-none absolute inset-0 opacity-25 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/stadium-hero.jpg')" }}
      />
      <div className="pointer-events-none absolute inset-0 stadium-vignette" />
      <Suspense fallback={null}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
