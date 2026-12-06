"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  Flag,
  MapPin,
  Pause,
  Play,
  Radio,
  RotateCcw,
  StepForward,
  Trophy,
  Zap,
} from "lucide-react";
import { FranchiseCrest } from "@/components/franchise/FranchiseCrest";
import { AnimatedNumber } from "@/components/animations/AnimatedNumber";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  formatEconomy,
  formatOvers,
  formatRunRate,
  formatStrikeRate,
} from "@/lib/utils";
import type {
  AppUser,
  DeliveryRecord,
  InningsState,
  MatchStateSnapshot,
} from "@/types/cricket";

function deliveryChipLabel(d: DeliveryRecord): string {
  if (d.isWicket) return "W";
  if (d.extraType === "WIDE") return "WD";
  if (d.extraType === "NO_BALL")
    return d.runsBatter > 0 ? `NB+${d.runsBatter}` : "NB";
  if (d.extraType === "BYE") return `B${d.runsExtras}`;
  if (d.extraType === "LEG_BYE") return `LB${d.runsExtras}`;
  return String(d.runsBatter);
}

function deliveryChipStyle(d: DeliveryRecord): string {
  if (d.isWicket)
    return "bg-[#EF4444] text-white border-[#FCA5A5]/60 shadow-[0_0_16px_rgba(239,68,68,0.5)]";
  if (d.isBoundarySix)
    return "bg-gradient-to-br from-[#F5C451] to-[#D99B26] text-[#050B19] border-amber-200 shadow-[0_0_16px_rgba(245,196,81,0.5)]";
  if (d.isBoundaryFour)
    return "bg-[#2563EB] text-white border-[#93C5FD]/60 shadow-[0_0_14px_rgba(59,130,246,0.45)]";
  if (d.extraType === "WIDE" || d.extraType === "NO_BALL")
    return "bg-purple-600/80 text-white border-purple-300/40";
  if (d.runsBatter === 0)
    return "bg-[#09152B] text-[#A9B8D0] border-[rgba(148,163,184,0.22)]";
  return "bg-[#162746] text-white border-[rgba(148,163,184,0.3)]";
}

export function LiveMatchClient({
  initialSnapshot,
  user,
}: {
  initialSnapshot: MatchStateSnapshot;
  user: AppUser | null;
}) {
  const [snap, setSnap] = useState<MatchStateSnapshot>(initialSnapshot);
  const [syncConnected, setSyncConnected] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "COMMENTARY" | "SCORECARD" | "TIMELINE" | "INFO"
  >("COMMENTARY");
  const [scorecardInnings, setScorecardInnings] = useState<1 | 2>(
    initialSnapshot.match.currentInnings
  );
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [flashBanner, setFlashBanner] = useState<{
    title: string;
    subtitle: string;
    tone: "SIX" | "FOUR" | "WICKET";
  } | null>(null);

  const lastSeenDeliveryId = useRef<string | null>(
    initialSnapshot.innings
      .flatMap((i) => i.deliveries)
      .slice(-1)[0]?.id ?? null
  );

  // Authoritative SSE subscription for live multi-tab / multiplayer sync
  useEffect(() => {
    const matchId = snap.match.id;
    let source: EventSource | null = null;
    let retryTimer: number | null = null;
    let closed = false;

    const connect = () => {
      if (closed) return;
      source = new EventSource(`/api/realtime/matches/${matchId}`);

      source.addEventListener("open", () => {
        setSyncConnected(true);
      });

      source.addEventListener("match_state", (event) => {
        try {
          const parsed = JSON.parse((event as MessageEvent).data) as {
            payload: MatchStateSnapshot;
          };
          if (parsed?.payload) {
            setSnap(parsed.payload);
            const newest = parsed.payload.innings
              .flatMap((i) => i.deliveries)
              .slice(-1)[0];
            if (newest && newest.id !== lastSeenDeliveryId.current) {
              lastSeenDeliveryId.current = newest.id;
              if (newest.isWicket) {
                setFlashBanner({
                  title: "WICKET!",
                  subtitle: newest.commentary,
                  tone: "WICKET",
                });
              } else if (newest.isBoundarySix) {
                setFlashBanner({
                  title: "MAXIMUM • 6 RUNS",
                  subtitle: newest.commentary,
                  tone: "SIX",
                });
              } else if (newest.isBoundaryFour) {
                setFlashBanner({
                  title: "BOUNDARY • 4 RUNS",
                  subtitle: newest.commentary,
                  tone: "FOUR",
                });
              }
            }
          }
        } catch {
          // Ignore malformed event
        }
      });

      source.onerror = () => {
        setSyncConnected(false);
        source?.close();
        if (!closed) {
          retryTimer = window.setTimeout(connect, 2500);
        }
      };
    };

    connect();
    return () => {
      closed = true;
      if (retryTimer) window.clearTimeout(retryTimer);
      source?.close();
    };
  }, [snap.match.id]);

  // Auto-dismiss boundary/wicket flash banner
  useEffect(() => {
    if (!flashBanner) return;
    const t = window.setTimeout(() => setFlashBanner(null), 2600);
    return () => window.clearTimeout(t);
  }, [flashBanner]);

  const canHostControl = Boolean(
    user &&
      (user.role === "ADMIN" ||
        (user.role === "MATCH_HOST" &&
          (!snap.fixture.hostUserId || snap.fixture.hostUserId === user.id)))
  );

  const activeInnings: InningsState | undefined =
    snap.innings.find((i) => i.inningsNumber === snap.match.currentInnings) ??
    snap.innings[0];

  const battingFranchise = activeInnings
    ? activeInnings.battingFranchiseId === snap.homeFranchise.id
      ? snap.homeFranchise
      : snap.awayFranchise
    : snap.homeFranchise;

  const bowlingFranchise = activeInnings
    ? activeInnings.bowlingFranchiseId === snap.homeFranchise.id
      ? snap.homeFranchise
      : snap.awayFranchise
    : snap.awayFranchise;

  const recentDeliveries = useMemo(() => {
    if (!activeInnings) return [];
    return activeInnings.deliveries.slice(-14);
  }, [activeInnings]);

  const striker = activeInnings?.batters.find(
    (b) => b.playerId === activeInnings.strikerId
  );
  const nonStriker = activeInnings?.batters.find(
    (b) => b.playerId === activeInnings.nonStrikerId
  );
  const currentBowler = activeInnings?.bowlers.find(
    (b) => b.playerId === activeInnings.currentBowlerId
  );
  const activePartnership = activeInnings?.partnerships.find((p) => p.isActive);

  const remainingBalls = Math.max(0, 120 - (activeInnings?.legalBalls ?? 0));
  const runsNeeded =
    activeInnings?.targetRuns !== null && activeInnings?.targetRuns !== undefined
      ? Math.max(0, activeInnings.targetRuns - activeInnings.totalRuns)
      : null;
  const requiredRR =
    runsNeeded !== null && remainingBalls > 0
      ? ((runsNeeded * 6) / remainingBalls).toFixed(2)
      : null;

  const runLifecycle = async (
    action: "START" | "PAUSE" | "RESUME" | "INNINGS_BREAK" | "START_SECOND_INNINGS" | "END"
  ) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/matches/${snap.match.id}/lifecycle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, expectedVersion: snap.match.version }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Action failed.");
        return;
      }
      setSnap(data);
      if (action === "START_SECOND_INNINGS") {
        setScorecardInnings(2);
      }
    } catch {
      setErrorMsg("Network error sending match control.");
    } finally {
      setBusy(false);
    }
  };

  const advanceDelivery = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const idempotencyKey =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `del-${Date.now()}-${Math.random()}`;
      const res = await fetch(`/api/matches/${snap.match.id}/deliveries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          expectedVersion: snap.match.version,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not advance delivery.");
        return;
      }
      setSnap(data.snapshot);
    } catch {
      setErrorMsg("Network error advancing delivery.");
    } finally {
      setBusy(false);
    }
  };

  const selectedScorecardInnings =
    snap.innings.find((i) => i.inningsNumber === scorecardInnings) ??
    snap.innings[0];

  return (
    <div className="relative min-h-screen pb-16">
      {/* Subtle Live Stadium Backdrop */}
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-20"
        style={{ backgroundImage: "url('/images/stadium-live.jpg')" }}
      />
      <div className="pointer-events-none fixed inset-0 stadium-vignette" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 pt-6 space-y-6">
        {/* Top Broadcast Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge
              variant={
                snap.match.status === "LIVE"
                  ? "live"
                  : snap.match.status === "COMPLETED"
                  ? "success"
                  : "gold"
              }
            >
              {snap.match.status.replace("_", " ")}
            </Badge>
            <span className="text-xs font-mono text-[#A9B8D0]">
              Match #{snap.match.matchNumber} • {snap.match.stage.replace("_", " ")}
            </span>
            <span className="text-xs text-[#A9B8D0] inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#3B82F6]" />
              {snap.venue.name}, {snap.venue.city}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium ${
                syncConnected
                  ? "border-[#22C55E]/40 bg-[#22C55E]/10 text-[#86EFAC]"
                  : "border-amber-400/40 bg-amber-400/10 text-amber-300"
              }`}
            >
              <Radio className="h-3 w-3" />
              {syncConnected ? "Realtime Synced" : "Reconnecting..."}
            </span>
            <span className="text-[#A9B8D0] hidden sm:inline">
              Host: {snap.hostUser?.displayName ?? "Assigned Host"}
            </span>
          </div>
        </div>

        {/* Animated Boundary / Wicket Event Overlay */}
        <AnimatePresence>
          {flashBanner && (
            <motion.div
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              className={`rounded-2xl border p-4 shadow-2xl ${
                flashBanner.tone === "WICKET"
                  ? "border-[#EF4444] bg-[#EF4444]/20"
                  : flashBanner.tone === "SIX"
                  ? "border-[#F5C451] bg-[#F5C451]/20"
                  : "border-[#3B82F6] bg-[#2563EB]/20"
              }`}
            >
              <div className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-white">
                {flashBanner.title}
              </div>
              <div className="text-xs sm:text-sm text-slate-100 mt-0.5">
                {flashBanner.subtitle}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MAIN BROADCAST SCOREBOARD */}
        <Card className="surface-elevated overflow-hidden border-[#3B82F6]/30">
          <div
            className="h-1.5 w-full"
            style={{
              background: `linear-gradient(90deg, ${snap.homeFranchise.primaryColor}, #F5C451, ${snap.awayFranchise.primaryColor})`,
            }}
          />
          <CardContent className="p-5 sm:p-6">
            <div className="grid gap-6 lg:grid-cols-12 items-center">
              {/* Batting Team & Score */}
              <div className="lg:col-span-6 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <FranchiseCrest
                    code={battingFranchise.code}
                    primaryColor={battingFranchise.primaryColor}
                    secondaryColor={battingFranchise.secondaryColor}
                    size={64}
                  />
                  <div>
                    <div className="text-xs uppercase tracking-widest text-[#F5C451] font-semibold">
                      {activeInnings ? `Innings ${activeInnings.inningsNumber} • Batting` : "Pre-Match"}
                    </div>
                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
                      {battingFranchise.name}
                    </h1>
                    {snap.match.tossWinnerFranchiseId && (
                      <div className="text-[11px] text-[#A9B8D0] mt-0.5">
                        Toss:{" "}
                        {snap.match.tossWinnerFranchiseId === snap.homeFranchise.id
                          ? snap.homeFranchise.code
                          : snap.awayFranchise.code}{" "}
                        elected to {snap.match.tossDecision}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-display text-5xl sm:text-6xl font-extrabold tabular-nums leading-none">
                    <AnimatedNumber value={activeInnings?.totalRuns ?? 0} />
                    <span className="text-[#A9B8D0]">/</span>
                    <AnimatedNumber value={activeInnings?.wickets ?? 0} />
                  </div>
                  <div className="mt-1 font-mono text-sm text-[#F5C451]">
                    Overs: {formatOvers(activeInnings?.legalBalls ?? 0)} / 20.0
                  </div>
                </div>
              </div>

              {/* Bowling Team, Rates & Target */}
              <div className="lg:col-span-6 flex flex-wrap items-center justify-between gap-4 border-t lg:border-t-0 lg:border-l border-[rgba(148,163,184,0.16)] pt-4 lg:pt-0 lg:pl-6">
                <div className="grid grid-cols-3 gap-4 text-center sm:text-left">
                  <div>
                    <div className="text-[11px] uppercase text-[#A9B8D0]">CRR</div>
                    <div className="font-mono text-xl font-bold text-white">
                      {formatRunRate(
                        activeInnings?.totalRuns ?? 0,
                        activeInnings?.legalBalls ?? 0
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase text-[#A9B8D0]">
                      {requiredRR ? "RRR" : "Target"}
                    </div>
                    <div className="font-mono text-xl font-bold text-[#F5C451]">
                      {requiredRR ?? activeInnings?.targetRuns ?? "1st Inn"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase text-[#A9B8D0]">
                      {runsNeeded !== null ? "Need" : "Extras"}
                    </div>
                    <div className="font-mono text-xl font-bold text-[#3B82F6]">
                      {runsNeeded !== null
                        ? `${runsNeeded} (${remainingBalls}b)`
                        : (activeInnings?.extrasWides ?? 0) +
                          (activeInnings?.extrasNoballs ?? 0) +
                          (activeInnings?.extrasByes ?? 0) +
                          (activeInnings?.extrasLegbyes ?? 0)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-[11px] text-[#A9B8D0] uppercase">
                      Bowling
                    </div>
                    <div className="font-display text-lg font-bold">
                      {bowlingFranchise.code}
                    </div>
                  </div>
                  <FranchiseCrest
                    code={bowlingFranchise.code}
                    primaryColor={bowlingFranchise.primaryColor}
                    secondaryColor={bowlingFranchise.secondaryColor}
                    size={44}
                  />
                </div>
              </div>
            </div>

            {/* Free Hit or Result Celebration Strip */}
            {activeInnings?.freeHitNext && (
              <div className="mt-4 rounded-xl border border-[#F5C451] bg-[#F5C451]/15 px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#F5C451] flex items-center gap-2">
                <Zap className="h-4 w-4" />
                FREE HIT ACTIVE — Next delivery cannot dismiss batter except Run Out
              </div>
            )}

            {snap.result && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-4 rounded-xl border border-[#F5C451]/60 bg-gradient-to-r from-[#F5C451]/20 via-[#2563EB]/20 to-[#F5C451]/20 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <Trophy className="h-7 w-7 text-[#F5C451]" />
                  <div>
                    <div className="font-display text-2xl font-extrabold text-white">
                      {snap.result.marginText}
                    </div>
                    {snap.result.playerOfMatchName && (
                      <div className="text-xs text-[#F5C451]">
                        Player of the Match: {snap.result.playerOfMatchName}
                      </div>
                    )}
                  </div>
                </div>
                <Badge variant="gold">Official Result Recorded</Badge>
              </motion.div>
            )}

            {/* Recent Deliveries Animated Chips */}
            <div className="mt-5 border-t border-[rgba(148,163,184,0.14)] pt-4 flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#A9B8D0] mr-1">
                Recent Balls:
              </span>
              {recentDeliveries.length === 0 ? (
                <span className="text-xs text-[#A9B8D0]">
                  Awaiting opening delivery...
                </span>
              ) : (
                recentDeliveries.map((d) => (
                  <motion.span
                    key={d.id}
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    className={`inline-flex h-8 min-w-8 px-2 items-center justify-center rounded-full border font-mono text-xs font-bold ${deliveryChipStyle(
                      d
                    )}`}
                    title={d.commentary}
                  >
                    {deliveryChipLabel(d)}
                  </motion.span>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* HOST-ONLY AUTHORITATIVE MATCH CONTROLS */}
        {canHostControl && (
          <Card className="border-[#F5C451]/45 bg-[#09152B]/95">
            <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#F5C451]" />
                  <span className="font-display text-lg font-bold">
                    Host Broadcast Controls
                  </span>
                  <Badge variant="gold">Server Engine v{snap.match.engineVersion}</Badge>
                </div>
                <p className="text-xs text-[#A9B8D0] mt-0.5">
                  Advance match progression one delivery at a time. Outcomes are
                  independently resolved on the server.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {(snap.match.status === "SCHEDULED" ||
                  snap.match.status === "PRE_MATCH") && (
                  <Button
                    variant="gold"
                    disabled={busy}
                    onClick={() => runLifecycle("START")}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Start Match
                  </Button>
                )}

                {snap.match.status === "LIVE" && (
                  <>
                    <Button
                      variant="gold"
                      size="lg"
                      disabled={busy}
                      onClick={advanceDelivery}
                    >
                      <StepForward className="h-4 w-4" />
                      Next Event
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => runLifecycle("PAUSE")}
                    >
                      <Pause className="h-4 w-4" />
                      Pause
                    </Button>
                  </>
                )}

                {snap.match.status === "PAUSED" && (
                  <Button
                    variant="success"
                    disabled={busy}
                    onClick={() => runLifecycle("RESUME")}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Resume
                  </Button>
                )}

                {snap.match.status === "INNINGS_BREAK" && (
                  <Button
                    variant="gold"
                    size="lg"
                    disabled={busy}
                    onClick={() => runLifecycle("START_SECOND_INNINGS")}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Start 2nd Innings
                  </Button>
                )}

                {snap.match.status !== "COMPLETED" &&
                  snap.match.status !== "NO_RESULT" &&
                  snap.match.status !== "SCHEDULED" && (
                    <Button
                      variant="danger"
                      disabled={busy}
                      onClick={() => runLifecycle("END")}
                    >
                      <Flag className="h-4 w-4" />
                      End Match
                    </Button>
                  )}
              </div>
            </CardContent>
            {errorMsg && (
              <div className="border-t border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-2 text-xs text-[#FCA5A5]">
                {errorMsg}
              </div>
            )}
          </Card>
        )}

        {/* CREASE & BOWLER LIVE STATS */}
        {activeInnings && (
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm uppercase tracking-wider text-[#A9B8D0]">
                  At The Crease
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-2.5">
                {[
                  { b: striker, onStrike: true },
                  { b: nonStriker, onStrike: false },
                ].map(({ b, onStrike }, idx) => (
                  <div
                    key={b?.id ?? idx}
                    className={`flex items-center justify-between rounded-lg p-2.5 ${
                      onStrike
                        ? "bg-[#2563EB]/15 border border-[#3B82F6]/35"
                        : "bg-[#09152B]"
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-sm text-white">
                        {b?.playerName ?? "—"}
                        {onStrike && (
                          <span className="ml-1 text-[#F5C451]">*</span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#A9B8D0]">
                        {b ? `${b.fours}x4 • ${b.sixes}x6 • SR ${formatStrikeRate(b.runs, b.ballsFaced)}` : "—"}
                      </div>
                    </div>
                    <div className="font-display text-2xl font-bold tabular-nums">
                      {b ? b.runs : 0}
                      <span className="text-xs text-[#A9B8D0] font-normal ml-1">
                        ({b ? b.ballsFaced : 0})
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm uppercase tracking-wider text-[#A9B8D0]">
                  Current Bowler
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="rounded-lg bg-[#09152B] p-3 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-base text-white">
                      {currentBowler?.playerName ?? "—"}
                    </div>
                    <div className="text-xs text-[#A9B8D0] mt-1">
                      Econ:{" "}
                      {currentBowler
                        ? formatEconomy(
                            currentBowler.runsConceded,
                            currentBowler.legalBalls
                          )
                        : "0.00"}{" "}
                      • Dots: {currentBowler?.dotBalls ?? 0}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-3xl font-extrabold text-[#F5C451] tabular-nums">
                      {currentBowler?.wickets ?? 0}-
                      {currentBowler?.runsConceded ?? 0}
                    </div>
                    <div className="font-mono text-xs text-[#A9B8D0]">
                      {formatOvers(currentBowler?.legalBalls ?? 0)} ov
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm uppercase tracking-wider text-[#A9B8D0]">
                  Current Partnership
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="rounded-lg bg-[#09152B] p-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-[#A9B8D0]">
                      {activePartnership
                        ? `Wicket #${activePartnership.wicketNumber}`
                        : "Partnership"}
                    </div>
                    <div className="text-sm font-semibold text-white mt-0.5">
                      {activePartnership
                        ? `${activePartnership.batter1Name} & ${activePartnership.batter2Name}`
                        : "—"}
                    </div>
                  </div>
                  <div className="font-display text-3xl font-extrabold text-[#22C55E] tabular-nums">
                    {activePartnership?.runs ?? 0}
                    <span className="text-xs text-[#A9B8D0] font-normal ml-1">
                      ({activePartnership?.balls ?? 0}b)
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TABS: COMMENTARY / SCORECARD / TIMELINE / INFO */}
        <div className="flex items-center gap-2 border-b border-[rgba(148,163,184,0.16)] pb-2 overflow-x-auto">
          {(["COMMENTARY", "SCORECARD", "TIMELINE", "INFO"] as const).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold uppercase tracking-wider cursor-pointer ${
                  activeTab === tab
                    ? "bg-[#2563EB] text-white"
                    : "text-[#A9B8D0] hover:bg-[#101E38] hover:text-white"
                }`}
              >
                {tab}
              </button>
            )
          )}
        </div>

        {activeTab === "COMMENTARY" && (
          <Card>
            <CardHeader>
              <CardTitle>Live Ball-by-Ball Commentary</CardTitle>
              <span className="text-xs text-[#A9B8D0]">
                Authoritative delivery ledger
              </span>
            </CardHeader>
            <CardContent className="space-y-2.5 max-h-[520px] overflow-y-auto">
              {!activeInnings || activeInnings.deliveries.length === 0 ? (
                <p className="text-sm text-[#A9B8D0]">
                  No deliveries bowled yet. Waiting for the Match Host to start the match.
                </p>
              ) : (
                [...activeInnings.deliveries].reverse().map((d) => (
                  <div
                    key={d.id}
                    className="flex items-start gap-3 rounded-xl border border-[rgba(148,163,184,0.12)] bg-[#09152B] p-3"
                  >
                    <span
                      className={`inline-flex h-8 min-w-8 px-2 items-center justify-center rounded-full border font-mono text-xs font-bold shrink-0 ${deliveryChipStyle(
                        d
                      )}`}
                    >
                      {deliveryChipLabel(d)}
                    </span>
                    <div className="text-sm text-slate-100 leading-relaxed">
                      {d.commentary}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === "SCORECARD" && (
          <div className="space-y-4">
            <div className="flex gap-2">
              {snap.innings.map((inn) => (
                <button
                  key={inn.id}
                  type="button"
                  onClick={() => setScorecardInnings(inn.inningsNumber)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                    scorecardInnings === inn.inningsNumber
                      ? "bg-[#F5C451] text-[#050B19]"
                      : "bg-[#101E38] text-[#A9B8D0]"
                  }`}
                >
                  Innings {inn.inningsNumber} (
                  {inn.battingFranchiseId === snap.homeFranchise.id
                    ? snap.homeFranchise.code
                    : snap.awayFranchise.code}
                  : {inn.totalRuns}/{inn.wickets})
                </button>
              ))}
            </div>

            {selectedScorecardInnings ? (
              <div className="grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                  <CardHeader>
                    <CardTitle>Batting Scorecard</CardTitle>
                    <span className="font-mono text-xs text-[#F5C451]">
                      {selectedScorecardInnings.totalRuns}/
                      {selectedScorecardInnings.wickets} (
                      {formatOvers(selectedScorecardInnings.legalBalls)} ov)
                    </span>
                  </CardHeader>
                  <CardContent className="p-0 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[rgba(148,163,184,0.14)] text-[11px] uppercase text-[#A9B8D0]">
                          <th className="py-2.5 px-4 text-left">Batter</th>
                          <th className="py-2.5 px-2 text-right">R</th>
                          <th className="py-2.5 px-2 text-right">B</th>
                          <th className="py-2.5 px-2 text-right">4s</th>
                          <th className="py-2.5 px-2 text-right">6s</th>
                          <th className="py-2.5 px-4 text-right">SR</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedScorecardInnings.batters.map((b) => (
                          <tr
                            key={b.id}
                            className="border-b border-[rgba(148,163,184,0.08)]"
                          >
                            <td className="py-2.5 px-4">
                              <div className="font-semibold text-white">
                                {b.playerName}
                                {!b.isOut && " *"}
                              </div>
                              <div className="text-[11px] text-[#A9B8D0]">
                                {b.isOut ? b.dismissalText : "not out"}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-right font-bold tabular-nums">
                              {b.runs}
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums text-[#A9B8D0]">
                              {b.ballsFaced}
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums text-[#3B82F6]">
                              {b.fours}
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums text-[#F5C451]">
                              {b.sixes}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono text-xs text-[#A9B8D0]">
                              {formatStrikeRate(b.runs, b.ballsFaced)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="px-4 py-3 text-xs text-[#A9B8D0] border-t border-[rgba(148,163,184,0.12)]">
                      Extras:{" "}
                      {selectedScorecardInnings.extrasWides +
                        selectedScorecardInnings.extrasNoballs +
                        selectedScorecardInnings.extrasByes +
                        selectedScorecardInnings.extrasLegbyes}{" "}
                      (wd {selectedScorecardInnings.extrasWides}, nb{" "}
                      {selectedScorecardInnings.extrasNoballs}, b{" "}
                      {selectedScorecardInnings.extrasByes}, lb{" "}
                      {selectedScorecardInnings.extrasLegbyes})
                    </div>
                  </CardContent>
                </Card>

                <Card className="lg:col-span-5">
                  <CardHeader>
                    <CardTitle>Bowling Figures</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[rgba(148,163,184,0.14)] text-[11px] uppercase text-[#A9B8D0]">
                          <th className="py-2.5 px-4 text-left">Bowler</th>
                          <th className="py-2.5 px-2 text-right">O</th>
                          <th className="py-2.5 px-2 text-right">M</th>
                          <th className="py-2.5 px-2 text-right">R</th>
                          <th className="py-2.5 px-2 text-right">W</th>
                          <th className="py-2.5 px-4 text-right">Econ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedScorecardInnings.bowlers.map((bw) => (
                          <tr
                            key={bw.id}
                            className="border-b border-[rgba(148,163,184,0.08)]"
                          >
                            <td className="py-2.5 px-4 font-semibold text-white">
                              {bw.playerName}
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono text-xs">
                              {formatOvers(bw.legalBalls)}
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums text-[#A9B8D0]">
                              {bw.maidens}
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums">
                              {bw.runsConceded}
                            </td>
                            <td className="py-2.5 px-2 text-right font-bold text-[#F5C451]">
                              {bw.wickets}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono text-xs text-[#A9B8D0]">
                              {formatEconomy(bw.runsConceded, bw.legalBalls)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card>
                <CardContent className="p-6 text-sm text-[#A9B8D0]">
                  Scorecard initializes as soon as the match begins.
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {activeTab === "TIMELINE" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Partnerships</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {!activeInnings || activeInnings.partnerships.length === 0 ? (
                  <p className="text-sm text-[#A9B8D0]">No partnerships yet.</p>
                ) : (
                  activeInnings.partnerships.map((pt) => (
                    <div
                      key={pt.id}
                      className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#09152B] p-3"
                    >
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold">
                          Wkt {pt.wicketNumber}: {pt.batter1Name} &{" "}
                          {pt.batter2Name}
                        </span>
                        <span className="font-mono font-bold text-[#F5C451]">
                          {pt.runs} ({pt.balls}b)
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Fall of Wickets</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {!activeInnings || activeInnings.fallOfWickets.length === 0 ? (
                  <p className="text-sm text-[#A9B8D0]">No wickets fallen yet.</p>
                ) : (
                  activeInnings.fallOfWickets.map((fw) => (
                    <div
                      key={fw.id}
                      className="flex items-center justify-between rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#09152B] p-3 text-sm"
                    >
                      <div>
                        <span className="font-bold text-[#EF4444]">
                          {fw.wicketNumber}-{fw.scoreAtFall}
                        </span>{" "}
                        <span className="text-white font-medium ml-2">
                          {fw.dismissedPlayerName}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-[#A9B8D0]">
                        {fw.overAtFall} ov
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "INFO" && (
          <Card>
            <CardHeader>
              <CardTitle>Venue & Pitch Conditions</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
              <div className="rounded-xl bg-[#09152B] p-4">
                <div className="text-xs text-[#A9B8D0]">Stadium</div>
                <div className="font-semibold mt-1">{snap.venue.name}</div>
                <div className="text-xs text-[#A9B8D0]">{snap.venue.city}</div>
              </div>
              <div className="rounded-xl bg-[#09152B] p-4">
                <div className="text-xs text-[#A9B8D0]">Pitch Pace / Spin</div>
                <div className="font-mono font-bold text-[#F5C451] mt-1">
                  Pace {snap.venue.pitchPaceRating} • Spin{" "}
                  {snap.venue.pitchSpinRating}
                </div>
              </div>
              <div className="rounded-xl bg-[#09152B] p-4">
                <div className="text-xs text-[#A9B8D0]">Average Boundary</div>
                <div className="font-mono font-bold mt-1">
                  {snap.venue.boundaryAvgMeters}m
                </div>
              </div>
              <div className="rounded-xl bg-[#09152B] p-4">
                <div className="text-xs text-[#A9B8D0]">Dew Factor</div>
                <div className="font-mono font-bold text-[#3B82F6] mt-1">
                  {Math.round(snap.match.dewFactor * 100)}% ({snap.match.weatherCondition})
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
