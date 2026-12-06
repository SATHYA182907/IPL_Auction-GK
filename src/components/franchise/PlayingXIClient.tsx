"use client";

import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Crown,
  Lock,
  Save,
  Shield,
} from "lucide-react";
import { TeamSubnav } from "@/components/franchise/TeamSubnav";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { validatePlayingXI } from "@/features/playing-xi/xiValidator";
import type { Franchise, PlayingXI, SquadPlayer } from "@/types/cricket";

export function PlayingXIClient({
  franchise,
  allFranchises,
  squad,
  initialXI,
  canEdit,
}: {
  franchise: Franchise;
  allFranchises: Franchise[];
  squad: SquadPlayer[];
  initialXI: PlayingXI | null;
  canEdit: boolean;
}) {
  const [selectedOrder, setSelectedOrder] = useState<string[]>(
    initialXI?.battingOrder ?? squad.slice(0, 11).map((p) => p.id)
  );
  const [captainId, setCaptainId] = useState<string>(
    initialXI?.captainId ?? squad[0]?.id ?? ""
  );
  const [wicketkeeperId, setWicketkeeperId] = useState<string>(
    initialXI?.wicketkeeperId ??
      squad.find((p) => p.role === "WICKET_KEEPER")?.id ??
      squad[0]?.id ??
      ""
  );
  const [xiStatus, setXiStatus] = useState<"DRAFT" | "LOCKED">(
    initialXI?.status ?? "DRAFT"
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const squadMap = useMemo(() => new Map(squad.map((p) => [p.id, p])), [squad]);

  const validation = useMemo(
    () =>
      validatePlayingXI({
        squad,
        playerIds: selectedOrder,
        captainId,
        wicketkeeperId,
        battingOrder: selectedOrder,
      }),
    [squad, selectedOrder, captainId, wicketkeeperId]
  );

  const togglePlayer = (playerId: string) => {
    if (!canEdit) return;
    setFeedback(null);
    setSelectedOrder((prev) => {
      if (prev.includes(playerId)) {
        return prev.filter((id) => id !== playerId);
      }
      if (prev.length >= 11) {
        return prev;
      }
      return [...prev, playerId];
    });
  };

  const moveOrder = (index: number, delta: -1 | 1) => {
    if (!canEdit) return;
    const target = index + delta;
    if (target < 0 || target >= selectedOrder.length) return;
    const copy = [...selectedOrder];
    const tmp = copy[index];
    copy[index] = copy[target];
    copy[target] = tmp;
    setSelectedOrder(copy);
  };

  const handleSave = async (lock: boolean) => {
    if (!canEdit || !validation.valid) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/team/playing-xi", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          franchiseId: franchise.id,
          fixtureId: null,
          playerIds: selectedOrder,
          captainId,
          wicketkeeperId,
          battingOrder: selectedOrder,
          lock,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", msg: data.error || "Failed to save Playing XI." });
        return;
      }
      setXiStatus(data.playingXI.status);
      setFeedback({
        type: "success",
        msg: lock
          ? "Final Playing XI submitted and locked!"
          : "Playing XI draft saved successfully.",
      });
    } catch {
      setFeedback({ type: "error", msg: "Network error saving Playing XI." });
    } finally {
      setSaving(false);
    }
  };

  const selectedSet = new Set(selectedOrder);

  return (
    <div className="pb-16">
      <TeamSubnav
        franchise={franchise}
        allFranchises={allFranchises}
        canEdit={canEdit}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 mt-6 space-y-6">
        {/* Validation & Action Bar */}
        <Card className="surface-elevated">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant={xiStatus === "LOCKED" ? "success" : "blue"}>
                Status: {xiStatus}
              </Badge>
              <Badge
                variant={selectedOrder.length === 11 ? "success" : "danger"}
              >
                Selected: {selectedOrder.length} / 11
              </Badge>
              <Badge
                variant={validation.overseasCount <= 4 ? "blue" : "danger"}
              >
                Overseas: {validation.overseasCount} / 4 Max
              </Badge>
              <Badge
                variant={validation.bowlingOptionsCount >= 5 ? "success" : "danger"}
              >
                Bowling Options: {validation.bowlingOptionsCount} / 5+
              </Badge>
            </div>

            {canEdit ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="secondary"
                  disabled={!validation.valid || saving}
                  onClick={() => handleSave(false)}
                >
                  <Save className="h-4 w-4" />
                  Save Draft
                </Button>
                <Button
                  variant="gold"
                  disabled={!validation.valid || saving}
                  onClick={() => handleSave(true)}
                >
                  <Lock className="h-4 w-4" />
                  Submit Final XI
                </Button>
              </div>
            ) : (
              <Badge variant="default">
                Sign in as {franchise.code} Owner to modify XI
              </Badge>
            )}
          </CardContent>
        </Card>

        {feedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm flex items-center gap-2 ${
              feedback.type === "success"
                ? "border-[#22C55E]/40 bg-[#22C55E]/15 text-[#86EFAC]"
                : "border-[#EF4444]/40 bg-[#EF4444]/15 text-[#FCA5A5]"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.msg}</span>
          </div>
        )}

        {!validation.valid && (
          <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-4 space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-[#FCA5A5] flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4" />
              Selection Validation Required
            </div>
            {validation.errors.map((err) => (
              <div key={err} className="text-xs text-[#FCA5A5]">
                • {err}
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Squad Pool */}
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Squad Pool ({squad.length})</CardTitle>
              <span className="text-xs text-[#A9B8D0]">
                Click players to add/remove from XI
              </span>
            </CardHeader>
            <CardContent className="space-y-2 max-h-[640px] overflow-y-auto">
              {squad.map((p) => {
                const active = selectedSet.has(p.id);
                return (
                  <motion.button
                    key={p.id}
                    type="button"
                    whileTap={canEdit ? { scale: 0.99 } : undefined}
                    onClick={() => togglePlayer(p.id)}
                    disabled={!canEdit}
                    className={`w-full flex items-center justify-between rounded-xl border p-3 text-left transition-all cursor-pointer disabled:cursor-default ${
                      active
                        ? "border-[#2563EB] bg-[#2563EB]/15"
                        : "border-[rgba(148,163,184,0.14)] bg-[#09152B] hover:border-[rgba(148,163,184,0.35)]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-white">
                          {p.fullName}
                        </span>
                        {p.isOverseas && <Badge variant="gold">OS</Badge>}
                        {active && <Badge variant="success">Selected</Badge>}
                      </div>
                      <div className="text-[11px] text-[#A9B8D0] mt-0.5">
                        {p.role.replace("_", " ")} • {p.battingStyle === "LEFT_HAND" ? "LHB" : "RHB"} •{" "}
                        {p.bowlingStyle}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 font-mono text-xs shrink-0">
                      <div className="text-right">
                        <div className="text-[#F5C451]">{p.battingRating}</div>
                        <div className="text-[9px] text-[#A9B8D0]">BAT</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[#3B82F6]">{p.bowlingRating}</div>
                        <div className="text-[9px] text-[#A9B8D0]">BWL</div>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </CardContent>
          </Card>

          {/* Right: Batting Order & Roles */}
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Official Batting Order (1–11)</CardTitle>
              <span className="text-xs text-[#A9B8D0]">
                Assign Captain (C) & Wicketkeeper (WK)
              </span>
            </CardHeader>
            <CardContent className="space-y-2">
              {selectedOrder.map((pid, idx) => {
                const p = squadMap.get(pid);
                if (!p) return null;
                const isC = captainId === p.id;
                const isWK = wicketkeeperId === p.id;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#09152B] px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-xs font-bold text-[#F5C451] w-5">
                        {idx + 1}.
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          {p.fullName}
                        </div>
                        <div className="text-[11px] text-[#A9B8D0]">
                          {p.role.replace("_", " ")}
                          {p.isOverseas ? " • OS" : ""}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => setCaptainId(p.id)}
                        title="Assign Captain"
                        className={`rounded-md px-2 py-1 text-[11px] font-bold border transition-colors cursor-pointer disabled:cursor-default ${
                          isC
                            ? "bg-[#F5C451] text-[#050B19] border-[#F5C451]"
                            : "bg-[#101E38] text-[#A9B8D0] border-[rgba(148,163,184,0.2)] hover:text-white"
                        }`}
                      >
                        <Crown className="inline h-3 w-3 mr-0.5" />C
                      </button>

                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => setWicketkeeperId(p.id)}
                        title="Assign Wicketkeeper"
                        className={`rounded-md px-2 py-1 text-[11px] font-bold border transition-colors cursor-pointer disabled:cursor-default ${
                          isWK
                            ? "bg-[#3B82F6] text-white border-[#3B82F6]"
                            : "bg-[#101E38] text-[#A9B8D0] border-[rgba(148,163,184,0.2)] hover:text-white"
                        }`}
                      >
                        <Shield className="inline h-3 w-3 mr-0.5" />
                        WK
                      </button>

                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => moveOrder(idx, -1)}
                            disabled={idx === 0}
                            aria-label={`Move ${p.fullName} up`}
                            className="rounded-md bg-[#101E38] p-1 text-[#A9B8D0] hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveOrder(idx, 1)}
                            disabled={idx === selectedOrder.length - 1}
                            aria-label={`Move ${p.fullName} down`}
                            className="rounded-md bg-[#101E38] p-1 text-[#A9B8D0] hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
