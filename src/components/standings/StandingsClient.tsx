"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Trophy } from "lucide-react";
import { FranchiseCrest } from "@/components/franchise/FranchiseCrest";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatNRR } from "@/lib/utils";
import type { StandingRow } from "@/types/cricket";

export function StandingsClient({
  standings,
  seasonLabel,
}: {
  standings: StandingRow[];
  seasonLabel: string;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 pb-20 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.22em] text-[#F5C451] font-semibold">
            {seasonLabel} Official Table
          </div>
          <h1 className="font-display text-4xl font-extrabold uppercase mt-1">
            League Standings & Net Run Rate
          </h1>
          <p className="text-xs text-[#A9B8D0] mt-1">
            Top 4 franchises qualify for Playoffs (1st & 2nd to Qualifier 1; 3rd &
            4th to Eliminator). All-out innings count full 20-over quota in NRR.
          </p>
        </div>
        <Badge variant="gold">
          <Trophy className="h-3.5 w-3.5" />
          Top 4 Playoff Zone
        </Badge>
      </div>

      <Card className="surface-elevated overflow-hidden">
        <CardHeader>
          <CardTitle>Points Table</CardTitle>
          <span className="text-xs text-[#A9B8D0]">
            Sorted by Points → Wins → Net Run Rate
          </span>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgba(148,163,184,0.16)] text-[11px] uppercase tracking-wider text-[#A9B8D0]">
                <th className="py-3 px-4 text-left">Pos</th>
                <th className="py-3 px-4 text-left">Team</th>
                <th className="py-3 px-3 text-center">Grp</th>
                <th className="py-3 px-3 text-right">M</th>
                <th className="py-3 px-3 text-right">W</th>
                <th className="py-3 px-3 text-right">L</th>
                <th className="py-3 px-3 text-right">NR</th>
                <th className="py-3 px-3 text-right">Pts</th>
                <th className="py-3 px-4 text-right">NRR</th>
                <th className="py-3 px-4 text-right">Form</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row, idx) => {
                const playoffCut = idx === 3;
                const inTopFour = idx < 4;
                return (
                  <motion.tr
                    key={row.franchiseId}
                    layout
                    transition={{ duration: 0.28 }}
                    className={`border-b hover:bg-[#162746]/45 transition-colors ${
                      playoffCut
                        ? "border-b-2 border-b-[#F5C451]/60"
                        : "border-[rgba(148,163,184,0.09)]"
                    }`}
                  >
                    <td className="py-3 px-4 font-mono text-xs font-bold">
                      <span
                        className={
                          inTopFour ? "text-[#F5C451]" : "text-[#A9B8D0]"
                        }
                      >
                        {idx + 1}
                        {inTopFour ? " Q" : ""}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <Link
                        href={`/team?franchise=${row.code}`}
                        className="flex items-center gap-3 hover:text-[#3B82F6] transition-colors"
                      >
                        <FranchiseCrest
                          code={row.code}
                          primaryColor={row.primaryColor}
                          size={30}
                        />
                        <div>
                          <div className="font-semibold text-white">
                            {row.name}
                          </div>
                          <div className="text-[10px] text-[#A9B8D0]">
                            {row.code}
                          </div>
                        </div>
                      </Link>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <Badge variant="default">{row.groupName}</Badge>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-[#A9B8D0]">
                      {row.played}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-[#22C55E] font-semibold">
                      {row.won}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-[#EF4444]">
                      {row.lost}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-[#A9B8D0]">
                      {row.noResult}
                    </td>
                    <td className="py-3 px-3 text-right font-display text-xl font-extrabold text-white tabular-nums">
                      {row.points}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono text-xs font-bold tabular-nums ${
                        row.netRunRate > 0
                          ? "text-[#22C55E]"
                          : row.netRunRate < 0
                          ? "text-[#EF4444]"
                          : "text-[#A9B8D0]"
                      }`}
                    >
                      {formatNRR(row.netRunRate)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        {row.formLastFive.length === 0 ? (
                          <span className="text-xs text-[#A9B8D0]">—</span>
                        ) : (
                          row.formLastFive.map((f, i) => (
                            <span
                              key={i}
                              className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                                f === "W"
                                  ? "bg-[#22C55E]/20 text-[#4ADE80]"
                                  : f === "L"
                                  ? "bg-[#EF4444]/20 text-[#F87171]"
                                  : "bg-[#162746] text-[#A9B8D0]"
                              }`}
                            >
                              {f}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
