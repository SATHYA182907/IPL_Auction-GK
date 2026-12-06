"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { VirtualIplLogo } from "@/components/franchise/FranchiseCrest";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export default function RecoverPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"REQUEST" | "RESET" | "DONE">("REQUEST");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/auth/recover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Unable to issue recovery token.");
      return;
    }
    if (data.devResetToken) {
      setToken(data.devResetToken);
      setStatusMsg(`Recovery token generated for local dev: ${data.devResetToken}`);
    } else {
      setStatusMsg("If an account matches that email, a reset link has been issued.");
    }
    setStep("RESET");
  };

  const resetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/auth/recover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to reset password.");
      return;
    }
    setStep("DONE");
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md surface-elevated">
        <CardHeader className="flex-col items-start gap-2">
          <VirtualIplLogo />
          <CardTitle className="text-2xl mt-2">Password Recovery</CardTitle>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-3 py-2 text-xs text-[#FCA5A5]">
              {error}
            </div>
          )}
          {statusMsg && (
            <div className="mb-4 rounded-lg border border-[#3B82F6]/40 bg-[#2563EB]/15 px-3 py-2 text-xs text-[#93C5FD] break-all">
              {statusMsg}
            </div>
          )}

          {step === "REQUEST" && (
            <form onSubmit={requestToken} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A9B8D0] mb-1">
                  Account Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <Button type="submit" variant="primary" className="w-full">
                Request Recovery Token
              </Button>
            </form>
          )}

          {step === "RESET" && (
            <form onSubmit={resetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A9B8D0] mb-1">
                  Recovery Token
                </label>
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A9B8D0] mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <Button type="submit" variant="gold" className="w-full">
                <KeyRound className="h-4 w-4" />
                Update Password
              </Button>
            </form>
          )}

          {step === "DONE" && (
            <div className="space-y-4 text-center">
              <p className="text-sm text-[#86EFAC]">
                Your password has been updated.
              </p>
              <Link href="/login" className="inline-block w-full">
                <Button variant="gold" className="w-full">
                  Return to Sign In
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
