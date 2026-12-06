"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { KeyRound, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { VirtualIplLogo } from "@/components/franchise/FranchiseCrest";
import { useAuth } from "@/components/layout/Providers";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

const QUICK_ACCOUNTS = [
  { label: "Match Host", email: "host@virtualipl.gg", role: "MATCH_HOST" },
  { label: "CSK Owner", email: "csk@virtualipl.gg", role: "OWNER" },
  { label: "MI Owner", email: "mi@virtualipl.gg", role: "OWNER" },
  { label: "RCB Owner", email: "rcb@virtualipl.gg", role: "OWNER" },
  { label: "Commissioner", email: "admin@virtualipl.gg", role: "ADMIN" },
  { label: "Spectator", email: "spectator@virtualipl.gg", role: "SPECTATOR" },
];

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function doLogin(targetEmail: string, targetPassword: string) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      await refreshUser();
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void doLogin(email, password);
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div
        className="pointer-events-none absolute inset-0 opacity-30 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/stadium-hero.jpg')" }}
      />
      <div className="pointer-events-none absolute inset-0 stadium-vignette" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-4xl grid gap-6 md:grid-cols-5"
      >
        <Card className="md:col-span-3 surface-elevated">
          <CardHeader className="flex-col items-start gap-2">
            <VirtualIplLogo />
            <CardTitle className="text-2xl mt-2">Franchise & Host Sign In</CardTitle>
            <p className="text-xs text-[#A9B8D0]">
              Enter your private Virtual IPL credentials to manage your Playing XI,
              tactics, or host live matches.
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
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium text-[#A9B8D0] mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="csk@virtualipl.gg"
                  className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-medium text-[#A9B8D0]"
                  >
                    Password
                  </label>
                  <Link
                    href="/recover"
                    className="text-xs text-[#3B82F6] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>

              <Button
                type="submit"
                variant="gold"
                className="w-full"
                disabled={submitting}
              >
                <KeyRound className="h-4 w-4" />
                {submitting ? "Authenticating..." : "Sign In to Arena"}
              </Button>
            </form>

            <div className="mt-5 flex items-center justify-between border-t border-[rgba(148,163,184,0.14)] pt-4 text-xs text-[#A9B8D0]">
              <span>Have a tournament invite?</span>
              <Link href="/register" className="text-[#F5C451] font-semibold hover:underline">
                Register Account →
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#F5C451]" />
              <CardTitle className="text-base">Quick Friend Roster</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <p className="text-xs text-[#A9B8D0] leading-relaxed">
              Sign in as any seeded league role (all other franchises{" "}
              <code className="text-slate-200">kkr/srh/rr/dc/pbks/gt/lsg@virtualipl.gg</code>{" "}
              use password <code className="text-[#F5C451]">VirtualIPL@2026</code>).
            </p>
            <div className="grid gap-2 pt-1">
              {QUICK_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("VirtualIPL@2026");
                    void doLogin(acc.email, "VirtualIPL@2026");
                  }}
                  className="flex items-center justify-between rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#09152B]/90 px-3 py-2 text-left hover:border-[#3B82F6]/60 hover:bg-[#162746] transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-3.5 w-3.5 text-[#3B82F6]" />
                    <div>
                      <div className="text-xs font-semibold text-white">
                        {acc.label}
                      </div>
                      <div className="text-[10px] text-[#A9B8D0]">{acc.email}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#F5C451]">
                    {acc.role}
                  </span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-2 text-[11px] text-[#A9B8D0]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E] shrink-0" />
              <span>Authenticated via server-signed HTTP-only cookies.</span>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
