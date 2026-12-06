"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, ShieldCheck, Sparkles, Trophy, Zap } from "lucide-react";
import { TeamSubnav } from "@/components/franchise/TeamSubnav";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { isSpinBowler } from "@/engine/batting/battingModel";
import { formatLocalDateTime, formatNRR } from "@/lib/utils";
import type {
  Fixture,
  Franchise,
  PlayingXI,
  SquadPlayer,
  StandingRow,
} from "@/types/cricket";

interface TeamHubProps {
  franchise: Franchise;
  allFranchises: Franchise[];
  squad: SquadPlayer[];
  playingXI: PlayingXI | null;
  standing: StandingRow | null;
  fixtures: Array<
    Fixture & {
      homeCode: string | null;
      awayCode: string | null;
      venueName: string | null;
      resultSummary?: string | null;
    }
  >;
  canEdit: boolean;
}

export function TeamHubClient({
  franchise,
  allFranchises,
  squad,
  playingXI,
  standing,
  fixtures,
  canEdit,
}: TeamHubProps) {
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") || "overview";
  const [roleFilter, setRoleFilter] = useState<string>("ALL");

  const analytics = useMemo(() => {
    const batters = squad.filter(
      (p) => p.role === "BATTER" || p.role === "WICKET_KEEPER" || p.role === "ALL_ROUNDER"
    );
    const bowlers = squad.filter((p) => p.role === "BOWLER" || p.role === "ALL_ROUNDER");
    const spinners = bowlers.filter((p) => isSpinBowler(p.bowlingStyle));
    const pacers = bowlers.filter((p) => !isSpinBowler(p.bowlingStyle) && p.bowlingStyle !== "None");
    const overseas = squad.filter((p) => p.isOverseas);

    const avgBat = Math.round(
      batters.reduce((s, p) => s + p.battingRating, 0) / Math.max(1, batters.length)
    );
    const avgBowl = Math.round(
      bowlers.reduce((s, p) => s + p.bowlingRating, 0) / Math.max(1, bowlers.length)
    );
    return {
      avgBat,
      avgBowl,
      spinCount: spinners.length,
      paceCount: pacers.length,
      overseasCount: overseas.length,
    };
  }, [squad]);

  const filteredSquad = useMemo(() => {
    if (roleFilter === "ALL") return squad;
    if (roleFilter === "OVERSEAS") return squad.filter((p) => p.isOverseas);
    return squad.filter((p) => p.role === roleFilter);
  }, [squad, roleFilter]);

  const xiSet = useMemo(
    () => new Set(playingXI?.playerIds ?? []),
    [playingXI]
  );

  const completedFixtures = fixtures.filter((f) => f.status === "COMPLETED");
  const upcomingFixtures = fixtures.filter((f) => f.status !== "COMPLETED");

  return (
    <div className="pb-16">
      <TeamSubnav
        franchise={franchise}
        allFranchises={allFranchises}
        canEdit={canEdit}
        activeTab={tab}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 mt-6 space-y-6">
        {tab === "overview" && (
          <>
            {/* Balance & Strength Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Card>
                <CardContent className="p-4">
                  <div className="text-xs uppercase text-[#A9B8D0]">Batting Strength</div>
                  <div className="font-display text-3xl font-extrabold text-[#F5C451] mt-1">
                    {analytics.avgBat}
                    <span className="text-sm text-[#A9B8D0] font-normal"> / 100</span>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-xs uppercase text-[#A9B8D0]">Bowling Strength</div>
                  <div className="font-display text-3xl font-extrabold text-[#3B82F6] mt-1">
                    {analytics.avgBowl}
                    <span className="text-sm text-[#A9B8D0] font-normal"> / 100</span>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-xs uppercase text-[#A9B8D0]">Pace Options</div>
                  <div className="font-display text-3xl font-extrabold mt-1">
                    {analytics.paceCount}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-xs uppercase text-[#A9B8D0]">Spin Options</div>
                  <div className="font-display text-3xl font-extrabold mt-1">
                    {analytics.spinCount}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-xs uppercase text-[#A9B8D0]">Squad Roster</div>
                  <div className="font-display text-3xl font-extrabold mt-1">
                    {squad.length}
                    <span className="text-xs text-[#A9B8D0] ml-1">
                      ({analytics.overseasCount} OS)
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#F5C451]" />
                    <CardTitle>Active Playing XI Preview</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={playingXI?.status === "LOCKED" ? "success" : "blue"}>
                      {playingXI?.status ?? "DRAFT"}
                    </Badge>
                    <Link href={`/team/playing-xi?franchise=${franchise.code}`}>
                      <Button size="sm" variant={canEdit ? "gold" : "secondary"}>
                        {canEdit ? "Edit XI" : "View XI"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(playingXI?.battingOrder ?? [])
                      .map((id) => squad.find((p) => p.id === id))
                      .filter((p): p is SquadPlayer => Boolean(p))
                      .map((p, idx) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#09152B] px-3 py-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono text-xs text-[#A9B8D0] w-4">
                              {idx + 1}.
                            </span>
                            <div className="truncate">
                              <div className="text-sm font-semibold text-white truncate">
                                {p.fullName}
                                {playingXI?.captainId === p.id && (
                                  <span className="ml-1.5 text-[10px] text-[#F5C451] font-bold">
                                    (C)
                                  </span>
                                )}
                                {playingXI?.wicketkeeperId === p.id && (
                                  <span className="ml-1 text-[10px] text-[#3B82F6] font-bold">
                                    (WK)
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#A9B8D0]">
                                {p.role.replace("_", " ")}
                                {p.isOverseas ? " • OS" : ""}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono text-xs text-[#F5C451]">
                            {p.role === "BOWLER" ? p.bowlingRating : p.battingRating}
                          </span>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-5">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-[#3B82F6]" />
                    <CardTitle>Season Standing & Tactical Actions</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-4 gap-2 rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#09152B] p-3 text-center">
                    <div>
                      <div className="text-[11px] text-[#A9B8D0]">Played</div>
                      <div className="font-display text-2xl font-bold">
                        {standing?.played ?? 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#A9B8D0]">Won</div>
                      <div className="font-display text-2xl font-bold text-[#22C55E]">
                        {standing?.won ?? 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#A9B8D0]">Points</div>
                      <div className="font-display text-2xl font-bold text-[#F5C451]">
                        {standing?.points ?? 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#A9B8D0]">NRR</div>
                      <div className="font-mono text-sm font-bold pt-1.5">
                        {formatNRR(standing?.netRunRate ?? 0)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Link
                      href={`/team/tactics?franchise=${franchise.code}`}
                      className="flex items-center justify-between rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#09152B] p-3.5 hover:border-[#3B82F6]/60 transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <Zap className="h-4 w-4 text-[#F5C451]" />
                        <div>
                          <div className="text-sm font-semibold">Match Tactics</div>
                          <div className="text-xs text-[#A9B8D0]">
                            Configure batting/bowling phase plans
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#3B82F6]" />
                    </Link>

                    <Link
                      href={`/team?franchise=${franchise.code}&tab=squad`}
                      className="flex items-center justify-between rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#09152B] p-3.5 hover:border-[#3B82F6]/60 transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
                        <div>
                          <div className="text-sm font-semibold">Full Squad Roster</div>
                          <div className="text-xs text-[#A9B8D0]">
                            Inspect all {squad.length} contracted players
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#3B82F6]" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {tab === "squad" && (
          <Card>
            <CardHeader className="flex-wrap">
              <CardTitle>Full Squad ({filteredSquad.length} Players)</CardTitle>
              <div className="flex flex-wrap gap-1.5">
                {["ALL", "BATTER", "WICKET_KEEPER", "ALL_ROUNDER", "BOWLER", "OVERSEAS"].map(
                  (f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setRoleFilter(f)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        roleFilter === f
                          ? "bg-[#2563EB] text-white"
                          : "bg-[#09152B] text-[#A9B8D0] hover:text-white"
                      }`}
                    >
                      {f.replace("_", " ")}
                    </button>
                  )
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[rgba(148,163,184,0.14)] text-[11px] uppercase text-[#A9B8D0]">
                    <th className="py-3 px-4 text-left">#</th>
                    <th className="py-3 px-4 text-left">Player</th>
                    <th className="py-3 px-3 text-left">Role</th>
                    <th className="py-3 px-3 text-left">Styles</th>
                    <th className="py-3 px-3 text-right">Bat</th>
                    <th className="py-3 px-3 text-right">Bowl</th>
                    <th className="py-3 px-3 text-right">Field</th>
                    <th className="py-3 px-4 text-right">XI Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSquad.map((p) => (
                    <tr
                      key={p.id}
                      className="border-b border-[rgba(148,163,184,0.08)] hover:bg-[#162746]/35"
                    >
                      <td className="py-2.5 px-4 font-mono text-xs text-[#A9B8D0]">
                        {p.jerseyNumber}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-white">{p.fullName}</div>
                        <div className="text-[11px] text-[#A9B8D0]">
                          {p.country} {p.isOverseas ? "• Overseas" : "• Domestic"}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge variant="default">{p.role.replace("_", " ")}</Badge>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#A9B8D0]">
                        {p.battingStyle === "LEFT_HAND" ? "LHB" : "RHB"} •{" "}
                        {p.bowlingStyle}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#F5C451]">
                        {p.battingRating}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#3B82F6]">
                        {p.bowlingRating}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#A9B8D0]">
                        {p.fieldingRating}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        {xiSet.has(p.id) ? (
                          <Badge variant="success">In XI</Badge>
                        ) : (
                          <span className="text-xs text-[#A9B8D0]">Bench</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}

        {tab === "performance" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Recent Results ({completedFixtures.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {completedFixtures.length === 0 ? (
                  <p className="text-sm text-[#A9B8D0]">
                    No matches completed yet for {franchise.code}.
                  </p>
                ) : (
                  completedFixtures.map((fx) => (
                    <Link
                      key={fx.id}
                      href={`/match/${fx.matchId ?? `match-${fx.matchNumber}`}`}
                      className="flex items-center justify-between rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#09152B] p-3 hover:border-[#3B82F6]/50"
                    >
                      <div>
                        <div className="font-semibold text-sm">
                          #{fx.matchNumber} {fx.homeCode} vs {fx.awayCode}
                        </div>
                        <div className="text-xs text-[#F5C451] mt-0.5">
                          {fx.resultSummary}
                        </div>
                      </div>
                      <Badge variant="success">Completed</Badge>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Upcoming Fixtures ({upcomingFixtures.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 max-h-[420px] overflow-y-auto">
                {upcomingFixtures.map((fx) => (
                  <div
                    key={fx.id}
                    className="flex items-center justify-between rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#09152B] p-3"
                  >
                    <div>
                      <div className="font-semibold text-sm">
                        Match #{fx.matchNumber} • {fx.homeCode} vs {fx.awayCode}
                      </div>
                      <div className="text-xs text-[#A9B8D0]">
                        {fx.venueName} • {formatLocalDateTime(fx.scheduledAt)}
                      </div>
                    </div>
                    <Badge variant={fx.status === "SCHEDULED" ? "blue" : "default"}>
                      {fx.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
