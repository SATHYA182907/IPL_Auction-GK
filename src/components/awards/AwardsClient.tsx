"use client";

import React from "react";
import { motion } from "motion/react";
import { Award, Crown, Flame, Shield, Sparkles, Trophy, Zap } from "lucide-react";
import { FranchiseCrest } from "@/components/franchise/FranchiseCrest";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import type { AwardEntry } from "@/types/cricket";

function accentStyles(accent: AwardEntry["accent"]) {
  switch (accent) {
    case "GOLD":
      return {
        border: "border-[#F5C451]/45",
        glow: "from-[#F5C451]/20 via-[#101E38] to-[#09152B]",
        badge: "gold" as const,
        icon: Crown,
        iconColor: "text-[#F5C451]",
      };
    case "PURPLE":
      return {
        border: "border-purple-400/45",
        glow: "from-purple-600/20 via-[#101E38] to-[#09152B]",
        badge: "purple" as const,
        icon: Flame,
        iconColor: "text-purple-300",
      };
    case "EMERALD":
      return {
        border: "border-[#22C55E]/40",
        glow: "from-[#22C55E]/15 via-[#101E38] to-[#09152B]",
        badge: "success" as const,
        icon: Zap,
        iconColor: "text-[#4ADE80]",
      };
    default:
      return {
        border: "border-[#3B82F6]/45",
        glow: "from-[#2563EB]/20 via-[#101E38] to-[#09152B]",
        badge: "blue" as const,
        icon: Trophy,
        iconColor: "text-[#60A5FA]",
      };
  }
}

export function AwardsClient({
  awards,
  seasonLabel,
}: {
  awards: AwardEntry[];
  seasonLabel: string;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 pb-20 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.22em] text-[#F5C451] font-semibold">
            {seasonLabel} Honors
          </div>
          <h1 className="font-display text-4xl font-extrabold uppercase mt-1">
            Tournament Awards & Caps
          </h1>
          <p className="text-xs text-[#A9B8D0] mt-1">
            Calculated dynamically from authoritative ball-by-ball tournament
            statistics.
          </p>
        </div>
        <Badge variant="gold">
          <Sparkles className="h-3.5 w-3.5" />
          Live Leaderboard Leaders
        </Badge>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {awards.map((a, idx) => {
          const st = accentStyles(a.accent);
          const Icon = st.icon;
          return (
            <motion.div
              key={a.awardKey}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              whileHover={{ y: -4 }}
            >
              <Card
                className={`h-full bg-gradient-to-b ${st.glow} ${st.border} overflow-hidden`}
              >
                <CardContent className="p-5 flex flex-col justify-between h-full gap-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge variant={st.badge}>{a.awardTitle}</Badge>
                      <div className="text-[11px] text-[#A9B8D0] mt-2">
                        {a.subtitle}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#050B19]/70 p-2.5 border border-[rgba(148,163,184,0.16)]">
                      <Icon className={`h-5 w-5 ${st.iconColor}`} />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="font-display text-2xl font-extrabold text-white">
                      {a.playerName ?? "Awaiting First Match"}
                    </div>
                    <div className="flex items-center gap-2">
                      {a.franchiseCode && (
                        <FranchiseCrest code={a.franchiseCode} size={24} />
                      )}
                      <span className="text-xs text-[#A9B8D0]">
                        {a.franchiseCode ?? "Season Opening"}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-[rgba(148,163,184,0.14)] pt-3">
                    <div className="font-display text-3xl font-extrabold text-[#F5C451] tabular-nums">
                      {a.metricValue}
                    </div>
                    <div className="text-[11px] text-[#A9B8D0] mt-0.5">
                      {a.secondaryMetric}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <Card>
        <CardContent className="p-5 flex items-center gap-3 text-xs text-[#A9B8D0]">
          <Shield className="h-4 w-4 text-[#3B82F6] shrink-0" />
          <span>
            <strong className="text-white">Integrity Guarantee:</strong>{" "}
            Orange Cap, Purple Cap, MVP, and boundary leaders are computed
            exclusively from persisted deliveries in the database—never mocked.
          </span>
          <Award className="h-4 w-4 text-[#F5C451] ml-auto shrink-0" />
        </CardContent>
      </Card>
    </div>
  );
}
