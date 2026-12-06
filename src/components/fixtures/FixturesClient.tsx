"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Check, Clock, MapPin, Play, UserCheck } from "lucide-react";
import { FranchiseCrest } from "@/components/franchise/FranchiseCrest";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { formatLocalDateTime } from "@/lib/utils";
import type { AppUser, Fixture, Franchise, Venue } from "@/types/cricket";

type FixtureRow = Fixture & {
  homeCode: string | null;
  homeName: string | null;
  homeColor: string | null;
  awayCode: string | null;
  awayName: string | null;
  awayColor: string | null;
  venueName: string | null;
  venueCity: string | null;
  hostName: string | null;
};

export function FixturesClient({
  initialFixtures,
  franchises,
  venues,
  hosts,
  user,
}: {
  initialFixtures: FixtureRow[];
  franchises: Franchise[];
  venues: Venue[];
  hosts: AppUser[];
  user: AppUser | null;
}) {
  const [fixtures, setFixtures] = useState<FixtureRow[]>(initialFixtures);
  const [stageFilter, setStageFilter] = useState<string>("ALL");
  const [teamFilter, setTeamFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [editingFixture, setEditingFixture] = useState<FixtureRow | null>(null);
  const [dateInput, setDateInput] = useState<string>("");
  const [hostInput, setHostInput] = useState<string>("");
  const [venueInput, setVenueInput] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return fixtures.filter((f) => {
      if (stageFilter === "LEAGUE" && f.stage !== "LEAGUE") return false;
      if (stageFilter === "PLAYOFFS" && f.stage === "LEAGUE") return false;
      if (stageFilter === "FINAL" && f.stage !== "FINAL") return false;
      if (
        teamFilter !== "ALL" &&
        f.homeCode !== teamFilter &&
        f.awayCode !== teamFilter
      ) {
        return false;
      }
      if (statusFilter !== "ALL" && f.status !== statusFilter) return false;
      return true;
    });
  }, [fixtures, stageFilter, teamFilter, statusFilter]);

  const openScheduleModal = (fx: FixtureRow) => {
    setEditingFixture(fx);
    const baseIso = fx.proposedAt || fx.scheduledAt || new Date().toISOString();
    setDateInput(baseIso.slice(0, 16));
    setHostInput(fx.hostUserId || hosts[0]?.id || "");
    setVenueInput(fx.venueId || venues[0]?.id || "");
  };

  const submitSchedule = async (action: "PROPOSE" | "CONFIRM" | "ADMIN_ASSIGN") => {
    if (!editingFixture) return;
    setSaving(true);
    try {
      const isoDate = dateInput ? new Date(dateInput).toISOString() : null;
      const res = await fetch(`/api/fixtures/${editingFixture.id}/schedule`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          scheduledAt: isoDate,
          hostUserId: action === "ADMIN_ASSIGN" ? hostInput : undefined,
          venueId: action === "ADMIN_ASSIGN" ? venueInput : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.fixture) {
        setFixtures((prev) =>
          prev.map((item) =>
            item.id === editingFixture.id ? { ...item, ...data.fixture } : item
          )
        );
        setEditingFixture(null);
      }
    } finally {
      setSaving(false);
    }
  };

  const canManageFixture = (fx: FixtureRow) => {
    if (!user) return false;
    if (user.role === "ADMIN") return true;
    return (
      user.role === "FRANCHISE_OWNER" &&
      (user.franchiseId === fx.homeFranchiseId ||
        user.franchiseId === fx.awayFranchiseId)
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 pb-20 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.22em] text-[#3B82F6] font-semibold">
            Season 2026 Schedule
          </div>
          <h1 className="font-display text-4xl font-extrabold uppercase mt-1">
            Fixtures & Friend Scheduling
          </h1>
          <p className="text-xs text-[#A9B8D0] mt-1">
            70 League Matches (14 per franchise) + 4 Playoffs. Participating owners
            propose and confirm match times together.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["ALL", "LEAGUE", "PLAYOFFS", "FINAL"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                stageFilter === st
                  ? "bg-[#2563EB] text-white"
                  : "bg-[#101E38] text-[#A9B8D0] hover:text-white"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-xs text-[#A9B8D0]">Franchise:</label>
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-1.5 text-xs text-white"
            >
              <option value="ALL">All 10 Franchises</option>
              {franchises.map((f) => (
                <option key={f.id} value={f.code}>
                  {f.code} — {f.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-[#A9B8D0]">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-1.5 text-xs text-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="LIVE">LIVE</option>
              <option value="SCHEDULED">SCHEDULED</option>
              <option value="PROPOSED">PROPOSED</option>
              <option value="UNSCHEDULED">UNSCHEDULED</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>

          <span className="text-xs text-[#A9B8D0] ml-auto">
            Showing {filtered.length} of {fixtures.length} matches
          </span>
        </CardContent>
      </Card>

      {/* Fixtures List */}
      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map((fx) => {
          const matchRouteId = fx.matchId ?? `match-${fx.matchNumber}`;
          const readyToOpen = Boolean(fx.homeFranchiseId && fx.awayFranchiseId);
          return (
            <Card key={fx.id} className="hover:border-[#3B82F6]/45 transition-colors">
              <CardHeader className="py-3 px-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#F5C451]">
                    #{fx.matchNumber}
                  </span>
                  <Badge variant={fx.stage === "LEAGUE" ? "default" : "gold"}>
                    {fx.stage.replace("_", " ")}
                  </Badge>
                </div>
                <Badge
                  variant={
                    fx.status === "LIVE"
                      ? "live"
                      : fx.status === "COMPLETED"
                      ? "success"
                      : fx.status === "SCHEDULED"
                      ? "blue"
                      : "default"
                  }
                >
                  {fx.status}
                </Badge>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FranchiseCrest code={fx.homeCode ?? "TBD"} size={36} />
                    <div className="truncate">
                      <div className="font-display text-lg font-bold">
                        {fx.homeCode ?? "TBD"}
                      </div>
                      <div className="text-[11px] text-[#A9B8D0] truncate">
                        {fx.homeName ?? "Qualifier TBD"}
                      </div>
                    </div>
                  </div>

                  <span className="text-xs font-bold text-[#F5C451]">VS</span>

                  <div className="flex items-center gap-2.5 min-w-0 text-right">
                    <div className="truncate">
                      <div className="font-display text-lg font-bold">
                        {fx.awayCode ?? "TBD"}
                      </div>
                      <div className="text-[11px] text-[#A9B8D0] truncate">
                        {fx.awayName ?? "Qualifier TBD"}
                      </div>
                    </div>
                    <FranchiseCrest code={fx.awayCode ?? "TBD"} size={36} />
                  </div>
                </div>

                {fx.resultSummary && (
                  <div className="rounded-lg bg-[#22C55E]/10 border border-[#22C55E]/30 px-3 py-1.5 text-xs font-semibold text-[#86EFAC]">
                    {fx.resultSummary}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A9B8D0] border-t border-[rgba(148,163,184,0.12)] pt-2.5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-[#3B82F6]" />
                    {fx.venueName ?? "Playoff Venue"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3 w-3 text-[#F5C451]" />
                    {fx.status === "PROPOSED" && fx.proposedAt
                      ? `Proposed: ${formatLocalDateTime(fx.proposedAt)}`
                      : formatLocalDateTime(fx.scheduledAt)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[#A9B8D0] inline-flex items-center gap-1">
                    <UserCheck className="h-3 w-3 text-[#3B82F6]" />
                    Host: {fx.hostName ?? "Unassigned"}
                  </span>

                  <div className="flex items-center gap-2">
                    {canManageFixture(fx) &&
                      fx.status !== "COMPLETED" &&
                      fx.status !== "LIVE" && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openScheduleModal(fx)}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          {fx.status === "PROPOSED" ? "Confirm / Edit" : "Schedule"}
                        </Button>
                      )}
                    {readyToOpen && (
                      <Link href={`/match/${matchRouteId}`}>
                        <Button size="sm" variant="primary">
                          <Play className="h-3.5 w-3.5" />
                          Match Center
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Scheduling Modal */}
      <Modal
        open={Boolean(editingFixture)}
        onClose={() => setEditingFixture(null)}
        title={`Schedule Match #${editingFixture?.matchNumber ?? ""}`}
        subtitle={`${editingFixture?.homeCode ?? "TBD"} vs ${editingFixture?.awayCode ?? "TBD"}`}
      >
        {editingFixture && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A9B8D0] mb-1">
                Match Date & Time (Local)
              </label>
              <input
                type="datetime-local"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-sm text-white"
              />
            </div>

            {user?.role === "ADMIN" && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#A9B8D0] mb-1">
                    Assigned Match Host
                  </label>
                  <select
                    value={hostInput}
                    onChange={(e) => setHostInput(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-sm text-white"
                  >
                    {hosts.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.displayName} ({h.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A9B8D0] mb-1">
                    Venue
                  </label>
                  <select
                    value={venueInput}
                    onChange={(e) => setVenueInput(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-sm text-white"
                  >
                    {venues.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.city})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              {user?.role === "ADMIN" ? (
                <Button
                  variant="gold"
                  disabled={saving}
                  onClick={() => submitSchedule("ADMIN_ASSIGN")}
                >
                  <Check className="h-4 w-4" />
                  Confirm & Assign Host
                </Button>
              ) : (
                <>
                  <Button
                    variant="secondary"
                    disabled={saving}
                    onClick={() => submitSchedule("PROPOSE")}
                  >
                    Propose Time
                  </Button>
                  <Button
                    variant="gold"
                    disabled={saving}
                    onClick={() => submitSchedule("CONFIRM")}
                  >
                    <Check className="h-4 w-4" />
                    Confirm Agreed Time
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
