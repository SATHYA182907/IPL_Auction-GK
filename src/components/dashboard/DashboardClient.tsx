"use client";

import React, { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "motion/react";
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  Play,
  Shield,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { FranchiseCrest } from "@/components/franchise/FranchiseCrest";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatLocalDateTime, formatNRR } from "@/lib/utils";
import type {
  AppUser,
  AwardEntry,
  Fixture,
  Franchise,
  StandingRow,
  Tournament,
} from "@/types/cricket";

gsap.registerPlugin(ScrollTrigger);

const TrophyScene = dynamic(
  () =>
    import("@/components/animations/TrophyScene").then((mod) => mod.TrophyScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center">
        <div className="h-36 w-36 rounded-full border border-[#F5C451]/30 bg-[#101E38]/60 flex items-center justify-center animate-pulse">
          <Trophy className="h-14 w-14 text-[#F5C451]" />
        </div>
      </div>
    ),
  }
);

interface DashboardProps {
  user: AppUser | null;
  tournament: Tournament;
  franchises: Franchise[];
  standings: StandingRow[];
  awards: AwardEntry[];
  liveMatch: (Fixture & { homeCode: string | null; awayCode: string | null; venueName: string | null }) | null;
  nextFixture: (Fixture & { homeCode: string | null; awayCode: string | null; venueName: string | null }) | null;
  completedCount: number;
  totalCount: number;
}

export function DashboardClient({
  user,
  tournament,
  franchises,
  standings,
  awards,
  liveMatch,
  nextFixture,
  completedCount,
  totalCount,
}: DashboardProps) {
  const heroRef = useRef<HTMLDivElement>(null);
  const franchiseGridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".hero-stagger", {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: "power3.out",
      });

      if (franchiseGridRef.current) {
        gsap.from(".franchise-card-anim", {
          scrollTrigger: {
            trigger: franchiseGridRef.current,
            start: "top 85%",
            once: true,
          },
          y: 20,
          opacity: 0,
          duration: 0.55,
          stagger: 0.05,
          ease: "power2.out",
        });
      }
    }, heroRef);

    return () => ctx.revert();
  }, []);

  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const featuredFixture = liveMatch ?? nextFixture;
  const featuredMatchId = featuredFixture
    ? featuredFixture.matchId ?? `match-${featuredFixture.matchNumber}`
    : "match-1";

  const orangeCap = awards.find((a) => a.awardKey === "ORANGE_CAP");
  const purpleCap = awards.find((a) => a.awardKey === "PURPLE_CAP");

  return (
    <div ref={heroRef} className="pb-16">
      {/* CINEMATIC STADIUM HERO */}
      <section className="relative overflow-hidden border-b border-[rgba(148,163,184,0.16)]">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105 opacity-45"
          style={{ backgroundImage: "url('/images/stadium-hero.jpg')" }}
        />
        <div className="absolute inset-0 stadium-vignette" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="hero-stagger flex flex-wrap items-center gap-2.5">
                <Badge variant="gold">
                  <Sparkles className="h-3 w-3" />
                  {tournament.seasonLabel} • {tournament.status}
                </Badge>
                <Badge variant="blue">10 Franchises • 74 Matches</Badge>
                {user?.franchiseId && (
                  <Badge variant="success">
                    Owner: {franchises.find((f) => f.id === user.franchiseId)?.code}
                  </Badge>
                )}
              </div>

              <h1 className="hero-stagger font-display text-5xl sm:text-6xl lg:text-7xl font-extrabold uppercase tracking-tight leading-[0.95]">
                VIRTUAL <span className="gold-shimmer-text">IPL</span>
                <span className="block text-2xl sm:text-3xl font-bold text-[#A9B8D0] tracking-wide mt-2">
                  Multiplayer Franchise & Live Broadcast Arena
                </span>
              </h1>

              <p className="hero-stagger max-w-2xl text-sm sm:text-base text-[#A9B8D0] leading-relaxed">
                Ten friends. Ten iconic franchises. Owners command their Playing XI and
                phase-by-phase tactics, the Match Host drives every delivery live, and our
                authoritative simulation engine resolves realistic T20 cricket in real time.
              </p>

              <div className="hero-stagger flex flex-wrap items-center gap-3 pt-1">
                <Link href={`/match/${featuredMatchId}`}>
                  <Button variant="gold" size="lg">
                    <Play className="h-4 w-4 fill-current" />
                    {liveMatch ? "Watch Live Match" : "Open Match Center"}
                  </Button>
                </Link>
                <Link href="/fixtures">
                  <Button variant="secondary" size="lg">
                    View Tournament
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                {user?.role === "FRANCHISE_OWNER" && (
                  <Link href="/team/playing-xi">
                    <Button variant="primary" size="lg">
                      <Users className="h-4 w-4" />
                      My Playing XI
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            {/* Right Column: 3D Championship Trophy + Live/Next Broadcast Card */}
            <div className="lg:col-span-5 grid gap-4">
              <div className="hero-stagger relative h-56 sm:h-64 rounded-2xl border border-[#F5C451]/25 bg-[#09152B]/65 backdrop-blur-md overflow-hidden">
                <div className="absolute top-3 left-4 z-10">
                  <div className="text-[10px] uppercase tracking-[0.22em] text-[#F5C451] font-semibold">
                    Championship Silverware
                  </div>
                  <div className="font-display text-lg font-bold text-white">
                    VIRTUAL IPL TROPHY
                  </div>
                </div>
                <TrophyScene className="h-full w-full" />
              </div>

              {featuredFixture && (
                <div className="hero-stagger surface-glass rounded-2xl p-4 border border-[#3B82F6]/30">
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant={liveMatch ? "live" : "blue"}>
                      {liveMatch ? "Live Broadcast" : "Next Scheduled Fixture"}
                    </Badge>
                    <span className="text-xs font-mono text-[#A9B8D0]">
                      Match #{featuredFixture.matchNumber}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <FranchiseCrest
                        code={featuredFixture.homeCode ?? "CSK"}
                        size={40}
                      />
                      <div>
                        <div className="font-display text-xl font-bold">
                          {featuredFixture.homeCode ?? "TBD"}
                        </div>
                        <div className="text-[11px] text-[#A9B8D0]">Home</div>
                      </div>
                    </div>

                    <div className="text-center">
                      <span className="font-display text-sm font-bold text-[#F5C451] px-2.5 py-1 rounded-full bg-[#162746] border border-[#F5C451]/25">
                        VS
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 text-right">
                      <div>
                        <div className="font-display text-xl font-bold">
                          {featuredFixture.awayCode ?? "TBD"}
                        </div>
                        <div className="text-[11px] text-[#A9B8D0]">Away</div>
                      </div>
                      <FranchiseCrest
                        code={featuredFixture.awayCode ?? "MI"}
                        size={40}
                      />
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(148,163,184,0.14)] pt-2.5 text-[11px] text-[#A9B8D0]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[#3B82F6]" />
                      {featuredFixture.venueName}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3 text-[#F5C451]" />
                      {formatLocalDateTime(featuredFixture.scheduledAt)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* TOURNAMENT OVERVIEW METRICS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 -mt-6 relative z-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="surface-elevated">
            <CardContent className="p-4">
              <div className="text-xs uppercase tracking-wider text-[#A9B8D0]">
                Tournament Progress
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="font-display text-3xl font-extrabold tabular-nums">
                  {completedCount}{" "}
                  <span className="text-base font-medium text-[#A9B8D0]">
                    / {totalCount}
                  </span>
                </span>
                <span className="text-xs font-semibold text-[#F5C451]">
                  {progressPct}%
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#09152B] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#F5C451] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="mt-1.5 text-[11px] text-[#A9B8D0]">
                {totalCount - completedCount} matches remaining
              </div>
            </CardContent>
          </Card>

          <Card className="surface-elevated">
            <CardContent className="p-4">
              <div className="text-xs uppercase tracking-wider text-[#A9B8D0]">
                Table Leader
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <FranchiseCrest
                  code={standings[0]?.code ?? "CSK"}
                  size={36}
                />
                <div>
                  <div className="font-display text-2xl font-bold leading-none">
                    {standings[0]?.code ?? "—"}
                  </div>
                  <div className="text-xs text-[#A9B8D0] mt-1 tabular-nums">
                    {standings[0]?.points ?? 0} Pts • NRR{" "}
                    {formatNRR(standings[0]?.netRunRate ?? 0)}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="surface-elevated">
            <CardContent className="p-4">
              <div className="text-xs uppercase tracking-wider text-[#F5C451]">
                Orange Cap Leader
              </div>
              <div className="mt-1.5 font-display text-xl font-bold truncate">
                {orangeCap?.playerName ?? "Season Opening"}
              </div>
              <div className="text-xs text-[#A9B8D0] mt-0.5">
                {orangeCap?.playerName
                  ? `${orangeCap.metricValue} (${orangeCap.franchiseCode})`
                  : "Updated after first completed innings"}
              </div>
            </CardContent>
          </Card>

          <Card className="surface-elevated">
            <CardContent className="p-4">
              <div className="text-xs uppercase tracking-wider text-purple-300">
                Purple Cap Leader
              </div>
              <div className="mt-1.5 font-display text-xl font-bold truncate">
                {purpleCap?.playerName ?? "Season Opening"}
              </div>
              <div className="text-xs text-[#A9B8D0] mt-0.5">
                {purpleCap?.playerName
                  ? `${purpleCap.metricValue} (${purpleCap.franchiseCode})`
                  : "Updated after first completed innings"}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* ALL 10 FRANCHISES GRID */}
      <section
        ref={franchiseGridRef}
        className="mx-auto max-w-7xl px-4 sm:px-6 mt-12"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-xs uppercase tracking-[0.22em] text-[#3B82F6] font-semibold">
              League Franchises
            </div>
            <h2 className="font-display text-3xl font-extrabold uppercase mt-1">
              The 10 Contenders
            </h2>
          </div>
          <Link
            href="/team"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F5C451] hover:underline"
          >
            Manage Squad & Tactics <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {franchises.map((f) => {
            const isOwn = user?.franchiseId === f.id;
            return (
              <motion.div
                key={f.id}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.16 }}
                className="franchise-card-anim"
              >
                <Link href={`/team?franchise=${f.code}`}>
                  <Card
                    className={`h-full relative overflow-hidden hover:border-[#3B82F6]/60 transition-all ${
                      isOwn ? "ring-1 ring-[#F5C451]/60" : ""
                    }`}
                  >
                    <div
                      className="h-1.5 w-full"
                      style={{
                        background: `linear-gradient(90deg, ${f.primaryColor}, ${f.secondaryColor})`,
                      }}
                    />
                    <CardContent className="p-4 flex flex-col justify-between h-[calc(100%-6px)] gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <FranchiseCrest
                          code={f.code}
                          primaryColor={f.primaryColor}
                          secondaryColor={f.secondaryColor}
                          size={48}
                        />
                        <div className="flex flex-col items-end gap-1">
                          <Badge variant="default">Grp {f.groupName}</Badge>
                          {isOwn && <Badge variant="gold">Your Team</Badge>}
                        </div>
                      </div>
                      <div>
                        <div className="font-display text-xl font-bold text-white leading-tight">
                          {f.name}
                        </div>
                        <div className="text-[11px] text-[#A9B8D0] mt-1 flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0 text-[#3B82F6]" />
                          <span className="truncate">{f.homeVenueName}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-[rgba(148,163,184,0.14)] pt-2.5 text-[11px] text-[#A9B8D0]">
                        <span className="truncate">Owner: {f.ownerName}</span>
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: f.primaryColor }}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* STANDINGS PREVIEW & QUICK ACTIONS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 mt-12 grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#F5C451]" />
              <CardTitle>Live Standings Top 5</CardTitle>
            </div>
            <Link
              href="/standings"
              className="text-xs font-semibold text-[#3B82F6] hover:underline"
            >
              Full Table →
            </Link>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[rgba(148,163,184,0.14)] text-[11px] uppercase tracking-wider text-[#A9B8D0]">
                  <th className="py-3 px-4 text-left">Pos</th>
                  <th className="py-3 px-4 text-left">Franchise</th>
                  <th className="py-3 px-3 text-right">M</th>
                  <th className="py-3 px-3 text-right">W</th>
                  <th className="py-3 px-3 text-right">Pts</th>
                  <th className="py-3 px-4 text-right">NRR</th>
                </tr>
              </thead>
              <tbody>
                {standings.slice(0, 5).map((row, idx) => (
                  <tr
                    key={row.franchiseId}
                    className="border-b border-[rgba(148,163,184,0.08)] hover:bg-[#162746]/40"
                  >
                    <td className="py-2.5 px-4 font-mono text-xs text-[#F5C451]">
                      #{idx + 1}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <FranchiseCrest code={row.code} size={26} />
                        <span className="font-semibold text-white">{row.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#A9B8D0]">
                      {row.played}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#22C55E]">
                      {row.won}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-bold text-white">
                      {row.points}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-mono text-xs">
                      {formatNRR(row.netRunRate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#3B82F6]" />
              <CardTitle>Tournament Command</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link
              href="/team/playing-xi"
              className="flex items-center justify-between rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#09152B] p-3.5 hover:border-[#3B82F6]/60 transition-colors"
            >
              <div>
                <div className="font-semibold text-sm text-white">
                  Playing XI Selection
                </div>
                <div className="text-xs text-[#A9B8D0]">
                  11 players, max 4 overseas, Captain & WK lock
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#3B82F6]" />
            </Link>
            <Link
              href="/team/tactics"
              className="flex items-center justify-between rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#09152B] p-3.5 hover:border-[#3B82F6]/60 transition-colors"
            >
              <div>
                <div className="font-semibold text-sm text-white">
                  Phase Tactics & Matchups
                </div>
                <div className="text-xs text-[#A9B8D0]">
                  Powerplay, Middle, Death plans & Fielding stance
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#3B82F6]" />
            </Link>
            <Link
              href="/fixtures"
              className="flex items-center justify-between rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#09152B] p-3.5 hover:border-[#3B82F6]/60 transition-colors"
            >
              <div>
                <div className="font-semibold text-sm text-white">
                  74-Match Fixture Center
                </div>
                <div className="text-xs text-[#A9B8D0]">
                  Friend-agreed match scheduling & Playoffs
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#3B82F6]" />
            </Link>
            <Link
              href="/stats"
              className="flex items-center justify-between rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#09152B] p-3.5 hover:border-[#3B82F6]/60 transition-colors"
            >
              <div>
                <div className="font-semibold text-sm text-white">
                  Player Analytics & Awards
                </div>
                <div className="text-xs text-[#A9B8D0]">
                  Orange Cap, Purple Cap, Strike Rates & Economy
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#3B82F6]" />
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
