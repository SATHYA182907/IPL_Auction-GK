"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Search, SlidersHorizontal, User } from "lucide-react";
import { FranchiseCrest } from "@/components/franchise/FranchiseCrest";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import {
  formatAverage,
  formatEconomy,
  formatOvers,
  formatStrikeRate,
} from "@/lib/utils";
import type {
  Franchise,
  Player,
  PlayerTournamentStat,
} from "@/types/cricket";

export function StatsClient({
  stats,
  franchises,
}: {
  stats: PlayerTournamentStat[];
  franchises: Franchise[];
}) {
  const [mode, setMode] = useState<"BATTING" | "BOWLING">("BATTING");
  const [search, setSearch] = useState("");
  const [franchiseFilter, setFranchiseFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<string>("DEFAULT");
  const [selectedProfile, setSelectedProfile] = useState<{
    player: Player;
    franchise: Franchise | null;
    stat: PlayerTournamentStat | null;
  } | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const openProfile = async (playerId: string) => {
    setLoadingProfile(true);
    try {
      const res = await fetch(`/api/stats?playerId=${playerId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedProfile(data);
      }
    } finally {
      setLoadingProfile(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = stats.filter((s) => {
      if (franchiseFilter !== "ALL" && s.franchiseCode !== franchiseFilter) {
        return false;
      }
      if (q && !s.fullName.toLowerCase().includes(q)) return false;
      return true;
    });

    if (mode === "BATTING") {
      return [...list].sort((a, b) => {
        if (sortBy === "SR") {
          return (
            b.runs / Math.max(1, b.ballsFaced) -
            a.runs / Math.max(1, a.ballsFaced)
          );
        }
        if (sortBy === "SIXES") return b.sixes - a.sixes || b.runs - a.runs;
        if (sortBy === "FOURS") return b.fours - a.fours || b.runs - a.runs;
        if (sortBy === "HS") return b.highestScore - a.highestScore;
        return b.runs - a.runs || b.highestScore - a.highestScore;
      });
    }

    return [...list].sort((a, b) => {
      if (sortBy === "ECON") {
        const ea = a.ballsBowled > 0 ? a.runsConceded / a.ballsBowled : 999;
        const eb = b.ballsBowled > 0 ? b.runsConceded / b.ballsBowled : 999;
        return ea - eb;
      }
      if (sortBy === "DOTS") return b.dotBalls - a.dotBalls;
      return (
        b.wickets - a.wickets ||
        a.runsConceded / Math.max(1, a.ballsBowled) -
          b.runsConceded / Math.max(1, b.ballsBowled)
      );
    });
  }, [stats, search, franchiseFilter, mode, sortBy]);

  const chartData = useMemo(() => {
    return filtered.slice(0, 8).map((s) => ({
      name: s.fullName.split(" ").slice(-1)[0],
      value: mode === "BATTING" ? s.runs : s.wickets,
      secondary: mode === "BATTING" ? s.sixes : s.dotBalls,
    }));
  }, [filtered, mode]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 pb-20 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.22em] text-[#3B82F6] font-semibold">
            Tournament Analytics
          </div>
          <h1 className="font-display text-4xl font-extrabold uppercase mt-1">
            Player Statistics Centre
          </h1>
          <p className="text-xs text-[#A9B8D0] mt-1">
            Click any player to inspect their Virtual IPL attribute profile and
            career note.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("BATTING");
              setSortBy("DEFAULT");
            }}
            className={`rounded-lg px-4 py-2 text-xs font-semibold uppercase cursor-pointer ${
              mode === "BATTING"
                ? "bg-[#F5C451] text-[#050B19]"
                : "bg-[#101E38] text-[#A9B8D0]"
            }`}
          >
            Batting Leaders
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("BOWLING");
              setSortBy("DEFAULT");
            }}
            className={`rounded-lg px-4 py-2 text-xs font-semibold uppercase cursor-pointer ${
              mode === "BOWLING"
                ? "bg-[#2563EB] text-white"
                : "bg-[#101E38] text-[#A9B8D0]"
            }`}
          >
            Bowling Leaders
          </button>
        </div>
      </div>

      {/* Filters & Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#F5C451]" />
              <CardTitle>Search & Filter</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="h-4 w-4 text-[#A9B8D0] absolute left-3 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search player name..."
                className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] pl-9 pr-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-[#A9B8D0] mb-1">
                Franchise
              </label>
              <select
                value={franchiseFilter}
                onChange={(e) => setFranchiseFilter(e.target.value)}
                className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-sm text-white"
              >
                <option value="ALL">All Franchises</option>
                {franchises.map((f) => (
                  <option key={f.id} value={f.code}>
                    {f.code} — {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#A9B8D0] mb-1">
                Sort Metric
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-sm text-white"
              >
                {mode === "BATTING" ? (
                  <>
                    <option value="DEFAULT">Most Runs</option>
                    <option value="HS">Highest Score</option>
                    <option value="SR">Best Strike Rate</option>
                    <option value="SIXES">Most Sixes</option>
                    <option value="FOURS">Most Fours</option>
                  </>
                ) : (
                  <>
                    <option value="DEFAULT">Most Wickets</option>
                    <option value="ECON">Best Economy</option>
                    <option value="DOTS">Most Dot Balls</option>
                  </>
                )}
              </select>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>
              {mode === "BATTING"
                ? "Top Run-Scorers Visualization"
                : "Top Wicket-Takers Visualization"}
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#A9B8D0" fontSize={12} />
                <YAxis stroke="#A9B8D0" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#09152B",
                    borderColor: "rgba(148,163,184,0.28)",
                    borderRadius: "8px",
                    color: "#F8FAFC",
                  }}
                />
                <Bar
                  dataKey="value"
                  name={mode === "BATTING" ? "Runs" : "Wickets"}
                  fill={mode === "BATTING" ? "#F5C451" : "#3B82F6"}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {mode === "BATTING" ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[rgba(148,163,184,0.14)] text-[11px] uppercase text-[#A9B8D0]">
                  <th className="py-3 px-4 text-left">Player</th>
                  <th className="py-3 px-3 text-left">Team</th>
                  <th className="py-3 px-3 text-right">M</th>
                  <th className="py-3 px-3 text-right">Runs</th>
                  <th className="py-3 px-3 text-right">HS</th>
                  <th className="py-3 px-3 text-right">Avg</th>
                  <th className="py-3 px-3 text-right">SR</th>
                  <th className="py-3 px-3 text-right">4s</th>
                  <th className="py-3 px-3 text-right">6s</th>
                  <th className="py-3 px-4 text-right">50/100</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 40).map((s) => (
                  <tr
                    key={s.playerId}
                    onClick={() => openProfile(s.playerId)}
                    className="border-b border-[rgba(148,163,184,0.08)] hover:bg-[#162746]/45 cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-semibold text-white">
                      {s.fullName}
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge variant="default">{s.franchiseCode}</Badge>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#A9B8D0]">
                      {s.matches}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#F5C451] tabular-nums">
                      {s.runs}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {s.highestScore}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-[#A9B8D0]">
                      {formatAverage(s.runs, Math.max(0, s.inningsBatted - s.notOuts))}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs">
                      {formatStrikeRate(s.runs, s.ballsFaced)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#3B82F6]">
                      {s.fours}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#F5C451]">
                      {s.sixes}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-[#A9B8D0]">
                      {s.fifties}/{s.hundreds}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[rgba(148,163,184,0.14)] text-[11px] uppercase text-[#A9B8D0]">
                  <th className="py-3 px-4 text-left">Player</th>
                  <th className="py-3 px-3 text-left">Team</th>
                  <th className="py-3 px-3 text-right">M</th>
                  <th className="py-3 px-3 text-right">Ov</th>
                  <th className="py-3 px-3 text-right">Wkts</th>
                  <th className="py-3 px-3 text-right">Econ</th>
                  <th className="py-3 px-3 text-right">Avg</th>
                  <th className="py-3 px-3 text-right">Best</th>
                  <th className="py-3 px-3 text-right">Dots</th>
                  <th className="py-3 px-4 text-right">5W</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 40).map((s) => (
                  <tr
                    key={s.playerId}
                    onClick={() => openProfile(s.playerId)}
                    className="border-b border-[rgba(148,163,184,0.08)] hover:bg-[#162746]/45 cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-semibold text-white">
                      {s.fullName}
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge variant="default">{s.franchiseCode}</Badge>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#A9B8D0]">
                      {s.matches}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs">
                      {formatOvers(s.ballsBowled)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#3B82F6] tabular-nums">
                      {s.wickets}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs">
                      {formatEconomy(s.runsConceded, s.ballsBowled)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-[#A9B8D0]">
                      {s.wickets > 0 ? (s.runsConceded / s.wickets).toFixed(1) : "—"}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-[#F5C451]">
                      {s.bestBowlingWickets > 0
                        ? `${s.bestBowlingWickets}/${s.bestBowlingRuns}`
                        : "—"}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#A9B8D0]">
                      {s.dotBalls}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums">
                      {s.fiveWickets}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Player Profile Modal */}
      <Modal
        open={Boolean(selectedProfile) || loadingProfile}
        onClose={() => setSelectedProfile(null)}
        title={selectedProfile?.player.fullName ?? "Loading Player Profile..."}
        subtitle={
          selectedProfile
            ? `${selectedProfile.player.country} • ${selectedProfile.player.role.replace("_", " ")}`
            : undefined
        }
      >
        {selectedProfile && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-[#09152B] p-3.5 border border-[rgba(148,163,184,0.16)]">
              <div className="flex items-center gap-3">
                {selectedProfile.franchise ? (
                  <FranchiseCrest code={selectedProfile.franchise.code} size={40} />
                ) : (
                  <User className="h-8 w-8 text-[#A9B8D0]" />
                )}
                <div>
                  <div className="font-semibold text-white">
                    {selectedProfile.franchise?.name ?? "Free Agent"}
                  </div>
                  <div className="text-xs text-[#A9B8D0]">
                    {selectedProfile.player.battingStyle} •{" "}
                    {selectedProfile.player.bowlingStyle}
                  </div>
                </div>
              </div>
              <Badge variant="gold">
                {selectedProfile.player.isOverseas ? "Overseas" : "Domestic"}
              </Badge>
            </div>

            <div>
              <div className="text-xs uppercase tracking-wider text-[#F5C451] font-semibold mb-2">
                Simulation Engine Ratings ({selectedProfile.player.ratingSource})
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-[#09152B] p-2.5">
                  <div className="text-[11px] text-[#A9B8D0]">Batting</div>
                  <div className="font-display text-2xl font-bold text-[#F5C451]">
                    {selectedProfile.player.battingRating}
                  </div>
                </div>
                <div className="rounded-lg bg-[#09152B] p-2.5">
                  <div className="text-[11px] text-[#A9B8D0]">Bowling</div>
                  <div className="font-display text-2xl font-bold text-[#3B82F6]">
                    {selectedProfile.player.bowlingRating}
                  </div>
                </div>
                <div className="rounded-lg bg-[#09152B] p-2.5">
                  <div className="text-[11px] text-[#A9B8D0]">Fielding</div>
                  <div className="font-display text-2xl font-bold text-[#22C55E]">
                    {selectedProfile.player.fieldingRating}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#09152B] p-3 text-xs text-[#A9B8D0] space-y-1">
              <div>
                <strong className="text-white">Strengths:</strong>{" "}
                {selectedProfile.player.technicalStrengths.join(", ") || "Balanced"}
              </div>
              <div>
                <strong className="text-white">Weaknesses:</strong>{" "}
                {selectedProfile.player.technicalWeaknesses.join(", ") || "None noted"}
              </div>
              <div className="pt-1 text-[11px] italic">
                Note: Simulation ratings are estimated for Virtual IPL match resolution
                and separated from verified historical records.
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
