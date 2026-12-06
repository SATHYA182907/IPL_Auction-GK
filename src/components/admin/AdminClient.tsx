"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  MailPlus,
  ScrollText,
  Settings,
  UserPlus,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type {
  AppUser,
  AuditLogEntry,
  Franchise,
  InvitationRecord,
  Tournament,
  UserRole,
} from "@/types/cricket";

export function AdminClient({
  initialTournament,
  franchises,
  users,
  initialInvitations,
  auditLogs,
}: {
  initialTournament: Tournament;
  franchises: Franchise[];
  users: AppUser[];
  initialInvitations: InvitationRecord[];
  auditLogs: AuditLogEntry[];
}) {
  const [tournament, setTournament] = useState(initialTournament);
  const [invitations, setInvitations] = useState(initialInvitations);
  const [logs] = useState(auditLogs);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Invite form
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>("FRANCHISE_OWNER");
  const [inviteFranchiseId, setInviteFranchiseId] = useState(
    franchises[0]?.id ?? ""
  );

  // Player form
  const [pName, setPName] = useState("");
  const [pCountry, setPCountry] = useState("India");
  const [pFranchiseId, setPFranchiseId] = useState(franchises[0]?.id ?? "");
  const [pRole, setPRole] = useState<"BATTER" | "BOWLER" | "ALL_ROUNDER" | "WICKET_KEEPER">("BATTER");
  const [pBat, setPBat] = useState(78);
  const [pBowl, setPBowl] = useState(40);
  const [pField, setPField] = useState(76);

  // CSV Import
  const [csvText, setCsvText] = useState(
    "fullName,country,franchiseCode,role,battingStyle,bowlingStyle,battingRating,bowlingRating,fieldingRating,jerseyNumber\n"
  );

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "INVITE",
        payload: {
          email: inviteEmail,
          role: inviteRole,
          franchiseId: inviteRole === "FRANCHISE_OWNER" ? inviteFranchiseId : null,
        },
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setInvitations((prev) => [data.invitation, ...prev]);
      setInviteEmail("");
      setFeedback(`Invitation created! Register URL: /register?invite=${data.invitation.token}`);
    } else {
      setFeedback(data.error);
    }
  };

  const toggleScheduleLock = async () => {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "UPDATE_TOURNAMENT",
        payload: { fixtureScheduleLocked: !tournament.fixtureScheduleLocked },
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setTournament(data.tournament);
      setFeedback(
        data.tournament.fixtureScheduleLocked
          ? "Fixture schedule locked."
          : "Fixture schedule unlocked."
      );
    }
  };

  const createPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "CREATE_PLAYER",
        payload: {
          franchiseId: pFranchiseId,
          fullName: pName,
          country: pCountry,
          role: pRole,
          battingStyle: "RIGHT_HAND",
          bowlingStyle: pRole === "BOWLER" ? "Right-arm Fast Medium" : "None",
          battingRating: pBat,
          bowlingRating: pBowl,
          fieldingRating: pField,
        },
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setPName("");
      setFeedback(`Player ${data.player.fullName} registered to franchise squad.`);
    } else {
      setFeedback(data.error);
    }
  };

  const importCsv = async () => {
    const res = await fetch("/api/admin/players/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csvText }),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback(`Imported ${data.count} players via CSV.`);
    } else {
      setFeedback(data.error);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 pb-20 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.22em] text-[#F5C451] font-semibold">
            Commissioner Authority
          </div>
          <h1 className="font-display text-4xl font-extrabold uppercase mt-1">
            Tournament Admin Control
          </h1>
        </div>
        <Badge variant="gold">Server RBAC Protected</Badge>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/15 px-4 py-3 text-xs text-[#86EFAC] flex items-center gap-2 break-all">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Tournament Config */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-[#F5C451]" />
              <CardTitle>Tournament Configuration</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[#A9B8D0]">Tournament Name</span>
              <span className="font-semibold">{tournament.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A9B8D0]">Overs Per Innings</span>
              <span className="font-mono font-bold">
                {tournament.oversPerInnings}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A9B8D0]">Max Overseas in XI</span>
              <span className="font-mono font-bold">
                {tournament.maxOverseasXi}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[rgba(148,163,184,0.14)]">
              <span className="text-[#A9B8D0]">74-Match Fixture Lock</span>
              <Button size="sm" variant="secondary" onClick={toggleScheduleLock}>
                <Lock className="h-3.5 w-3.5" />
                {tournament.fixtureScheduleLocked ? "Locked (Click to Unlock)" : "Unlocked"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Private Invitations */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <MailPlus className="h-4 w-4 text-[#3B82F6]" />
              <CardTitle>Private Participant Invitations</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={sendInvite} className="grid gap-2.5 sm:grid-cols-3">
              <input
                type="email"
                required
                placeholder="friend@email.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-xs text-white"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as UserRole)}
                className="rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-xs text-white"
              >
                <option value="FRANCHISE_OWNER">FRANCHISE_OWNER</option>
                <option value="MATCH_HOST">MATCH_HOST</option>
                <option value="SPECTATOR">SPECTATOR</option>
              </select>
              {inviteRole === "FRANCHISE_OWNER" ? (
                <select
                  value={inviteFranchiseId}
                  onChange={(e) => setInviteFranchiseId(e.target.value)}
                  className="rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-xs text-white"
                >
                  {franchises.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.code}
                    </option>
                  ))}
                </select>
              ) : (
                <div />
              )}
              <Button type="submit" variant="gold" size="sm" className="sm:col-span-3">
                Generate Invite Link
              </Button>
            </form>

            <div className="max-h-36 overflow-y-auto space-y-1.5">
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between rounded-lg bg-[#09152B] px-3 py-1.5 text-[11px]"
                >
                  <span>
                    {inv.email} ({inv.role})
                  </span>
                  <code className="text-[#F5C451]">{inv.token.slice(0, 12)}...</code>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Manual Player Registration */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#22C55E]" />
              <CardTitle>Register Player to Squad</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={createPlayer} className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Player Full Name"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                className="rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                required
                placeholder="Country (India / Australia...)"
                value={pCountry}
                onChange={(e) => setPCountry(e.target.value)}
                className="rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-xs text-white"
              />
              <select
                value={pFranchiseId}
                onChange={(e) => setPFranchiseId(e.target.value)}
                className="rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-xs text-white"
              >
                {franchises.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.code} — {f.name}
                  </option>
                ))}
              </select>
              <select
                value={pRole}
                onChange={(e) =>
                  setPRole(
                    e.target.value as "BATTER" | "BOWLER" | "ALL_ROUNDER" | "WICKET_KEEPER"
                  )
                }
                className="rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-xs text-white"
              >
                <option value="BATTER">BATTER</option>
                <option value="BOWLER">BOWLER</option>
                <option value="ALL_ROUNDER">ALL_ROUNDER</option>
                <option value="WICKET_KEEPER">WICKET_KEEPER</option>
              </select>
              <div className="sm:col-span-2 grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-[#A9B8D0]">Batting</label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={pBat}
                    onChange={(e) => setPBat(Number(e.target.value))}
                    className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-2 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#A9B8D0]">Bowling</label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={pBowl}
                    onChange={(e) => setPBowl(Number(e.target.value))}
                    className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-2 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#A9B8D0]">Fielding</label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={pField}
                    onChange={(e) => setPField(Number(e.target.value))}
                    className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-2 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
              <Button type="submit" variant="primary" size="sm" className="sm:col-span-2">
                Register Player
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* CSV Import */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-[#F5C451]" />
              <CardTitle>Bulk CSV Player Import</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] p-3 font-mono text-[11px] text-slate-200"
            />
            <Button variant="secondary" size="sm" onClick={importCsv}>
              Import CSV Players
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Franchise Ownership Directory */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#3B82F6]" />
            <CardTitle>Franchise Owners & Roles ({users.length} Users)</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[rgba(148,163,184,0.14)] text-[#A9B8D0] uppercase">
                <th className="py-2.5 px-4 text-left">User</th>
                <th className="py-2.5 px-4 text-left">Email</th>
                <th className="py-2.5 px-4 text-left">Role</th>
                <th className="py-2.5 px-4 text-left">Franchise</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u.id}
                  className="border-b border-[rgba(148,163,184,0.08)]"
                >
                  <td className="py-2 px-4 font-semibold text-white">
                    {u.displayName}
                  </td>
                  <td className="py-2 px-4 text-[#A9B8D0]">{u.email}</td>
                  <td className="py-2 px-4">
                    <Badge variant={u.role === "ADMIN" ? "gold" : "blue"}>
                      {u.role}
                    </Badge>
                  </td>
                  <td className="py-2 px-4 text-[#A9B8D0]">
                    {franchises.find((f) => f.id === u.franchiseId)?.code ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Audit Logs */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ScrollText className="h-4 w-4 text-[#F5C451]" />
            <CardTitle>Authoritative Audit Log</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 max-h-72 overflow-y-auto">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#09152B] px-3 py-2 text-xs"
            >
              <div>
                <span className="font-mono font-bold text-[#F5C451]">
                  {log.action}
                </span>{" "}
                <span className="text-[#A9B8D0]">
                  by {log.actorName ?? "System"} ({log.entityType})
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#A9B8D0]">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
