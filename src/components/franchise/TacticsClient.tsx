"use client";

import React, { useState } from "react";
import { CheckCircle2, Lock, Save, ShieldAlert, Zap } from "lucide-react";
import { TeamSubnav } from "@/components/franchise/TeamSubnav";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type {
  DeathApproach,
  FieldingStance,
  Franchise,
  MiddleApproach,
  PowerplayApproach,
  SquadPlayer,
  TeamTactics,
} from "@/types/cricket";

export function TacticsClient({
  franchise,
  allFranchises,
  squad,
  initialTactics,
  canView,
  canEdit,
}: {
  franchise: Franchise;
  allFranchises: Franchise[];
  squad: SquadPlayer[];
  initialTactics: TeamTactics | null;
  canView: boolean;
  canEdit: boolean;
}) {
  const [pp, setPp] = useState<PowerplayApproach>(
    initialTactics?.powerplayApproach ?? "AGGRESSIVE"
  );
  const [mid, setMid] = useState<MiddleApproach>(
    initialTactics?.middleApproach ?? "BALANCED"
  );
  const [death, setDeath] = useState<DeathApproach>(
    initialTactics?.deathApproach ?? "ACCELERATE"
  );
  const [risk, setRisk] = useState<number>(initialTactics?.riskTolerance ?? 55);
  const [newBall, setNewBall] = useState(
    initialTactics?.newBallPriority ?? "SWING_STRIKE"
  );
  const [spinStrat, setSpinStrat] = useState(
    initialTactics?.spinStrategy ?? "CONTROL_MIDDLE"
  );
  const [deathBowl, setDeathBowl] = useState(
    initialTactics?.deathBowlingPriority ?? "YORKER_PACE"
  );
  const [fielding, setFielding] = useState<FieldingStance>(
    initialTactics?.fieldingStance ?? "BALANCED"
  );
  const [rotation, setRotation] = useState<string[]>(
    initialTactics?.bowlingRotation ?? []
  );
  const [isLocked, setIsLocked] = useState<boolean>(
    initialTactics?.isLocked ?? false
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const bowlers = squad.filter(
    (p) => p.role === "BOWLER" || p.role === "ALL_ROUNDER"
  );

  const toggleRotation = (playerId: string) => {
    if (!canEdit) return;
    setRotation((prev) =>
      prev.includes(playerId)
        ? prev.filter((id) => id !== playerId)
        : [...prev, playerId]
    );
  };

  const save = async (lock: boolean) => {
    if (!canEdit) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/team/tactics", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          franchiseId: franchise.id,
          fixtureId: null,
          powerplayApproach: pp,
          middleApproach: mid,
          deathApproach: death,
          riskTolerance: risk,
          preferredMatchups: {},
          newBallPriority: newBall,
          spinStrategy: spinStrat,
          deathBowlingPriority: deathBowl,
          bowlingRotation: rotation,
          fieldingStance: fielding,
          isLocked: lock,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || "Failed to save tactics.");
        return;
      }
      setIsLocked(data.tactics.isLocked);
      setMsg(lock ? "Match tactics locked for simulation!" : "Tactical draft saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pb-16">
      <TeamSubnav
        franchise={franchise}
        allFranchises={allFranchises}
        canEdit={canEdit}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 mt-6 space-y-6">
        {!canView ? (
          <Card className="surface-elevated">
            <CardContent className="p-8 text-center space-y-3">
              <ShieldAlert className="h-10 w-10 text-[#F5C451] mx-auto" />
              <h2 className="font-display text-2xl font-bold">
                Confidential Franchise Tactics
              </h2>
              <p className="text-sm text-[#A9B8D0] max-w-md mx-auto">
                Tactical approaches, bowling rotations, and risk tolerances are
                protected per franchise. Sign in as the {franchise.code} owner or
                Commissioner to view or edit.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="surface-elevated">
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Zap className="h-5 w-5 text-[#F5C451]" />
                  <div>
                    <div className="font-semibold text-sm">
                      Strategic Simulation Modifiers
                    </div>
                    <div className="text-xs text-[#A9B8D0]">
                      Preferences shape phase aggression, bowler rotation, and fielding rings.
                    </div>
                  </div>
                  <Badge variant={isLocked ? "success" : "blue"}>
                    {isLocked ? "Locked" : "Editable"}
                  </Badge>
                </div>

                {canEdit && (
                  <div className="flex items-center gap-2.5">
                    <Button
                      variant="secondary"
                      disabled={saving}
                      onClick={() => save(false)}
                    >
                      <Save className="h-4 w-4" />
                      Save Tactics
                    </Button>
                    <Button
                      variant="gold"
                      disabled={saving}
                      onClick={() => save(true)}
                    >
                      <Lock className="h-4 w-4" />
                      Lock Strategy
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {msg && (
              <div className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/15 px-4 py-3 text-sm text-[#86EFAC] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                {msg}
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Batting Tactics */}
              <Card>
                <CardHeader>
                  <CardTitle>Batting Phase Plan</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#A9B8D0] mb-2">
                      Powerplay (Overs 1–6)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          "CONSERVATIVE",
                          "BALANCED",
                          "AGGRESSIVE",
                          "ULTRA_ATTACK",
                        ] as PowerplayApproach[]
                      ).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={!canEdit}
                          onClick={() => setPp(opt)}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-semibold cursor-pointer ${
                            pp === opt
                              ? "border-[#F5C451] bg-[#F5C451]/15 text-[#F5C451]"
                              : "border-[rgba(148,163,184,0.16)] bg-[#09152B] text-[#A9B8D0]"
                          }`}
                        >
                          {opt.replace("_", " ")}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#A9B8D0] mb-2">
                      Middle Overs (Overs 7–15)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          "ANCHOR",
                          "BALANCED",
                          "PRESSURE_SPIN",
                          "ACCELERATE",
                        ] as MiddleApproach[]
                      ).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={!canEdit}
                          onClick={() => setMid(opt)}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-semibold cursor-pointer ${
                            mid === opt
                              ? "border-[#3B82F6] bg-[#2563EB]/20 text-white"
                              : "border-[rgba(148,163,184,0.16)] bg-[#09152B] text-[#A9B8D0]"
                          }`}
                        >
                          {opt.replace("_", " ")}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#A9B8D0] mb-2">
                      Death Overs (Overs 16–20)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          "CONSOLIDATE",
                          "BALANCED",
                          "ACCELERATE",
                          "ALL_OUT",
                        ] as DeathApproach[]
                      ).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={!canEdit}
                          onClick={() => setDeath(opt)}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-semibold cursor-pointer ${
                            death === opt
                              ? "border-[#F5C451] bg-[#F5C451]/15 text-[#F5C451]"
                              : "border-[rgba(148,163,184,0.16)] bg-[#09152B] text-[#A9B8D0]"
                          }`}
                        >
                          {opt.replace("_", " ")}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="font-semibold uppercase tracking-wider text-[#A9B8D0]">
                        Risk Tolerance
                      </span>
                      <span className="font-mono font-bold text-[#F5C451]">
                        {risk} / 100
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      disabled={!canEdit}
                      value={risk}
                      onChange={(e) => setRisk(Number(e.target.value))}
                      className="w-full accent-[#F5C451]"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Bowling & Fielding Tactics */}
              <Card>
                <CardHeader>
                  <CardTitle>Bowling & Fielding Tactics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs text-[#A9B8D0] mb-1.5">
                        New Ball Priority
                      </label>
                      <select
                        disabled={!canEdit}
                        value={newBall}
                        onChange={(e) => setNewBall(e.target.value)}
                        className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-xs text-white"
                      >
                        <option value="SWING_STRIKE">Swing & Wickets</option>
                        <option value="HARD_LENGTH">Hard Length Containment</option>
                        <option value="SPIN_POWERPLAY">Spin Surprise</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-[#A9B8D0] mb-1.5">
                        Spin Strategy
                      </label>
                      <select
                        disabled={!canEdit}
                        value={spinStrat}
                        onChange={(e) => setSpinStrat(e.target.value)}
                        className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-xs text-white"
                      >
                        <option value="CONTROL_MIDDLE">Control Middle Overs</option>
                        <option value="ATTACK_SPIN">Attacking Fields</option>
                        <option value="MATCHUP_HOLD">Left-Right Matchup</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-[#A9B8D0] mb-1.5">
                        Death Priority
                      </label>
                      <select
                        disabled={!canEdit}
                        value={deathBowl}
                        onChange={(e) => setDeathBowl(e.target.value)}
                        className="w-full rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#09152B] px-3 py-2 text-xs text-white"
                      >
                        <option value="YORKER_PACE">Yorker Pace</option>
                        <option value="WIDE_SLOWER">Wide Slower Cutters</option>
                        <option value="MIXED_VARIATION">Mixed Variations</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#A9B8D0] mb-2">
                      Fielding Stance
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          "AGGRESSIVE",
                          "BALANCED",
                          "DEFENSIVE",
                          "BOUNDARY_PROTECTION",
                        ] as FieldingStance[]
                      ).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={!canEdit}
                          onClick={() => setFielding(st)}
                          className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                            fielding === st
                              ? "border-[#22C55E] bg-[#22C55E]/15 text-[#86EFAC]"
                              : "border-[rgba(148,163,184,0.16)] bg-[#09152B] text-[#A9B8D0]"
                          }`}
                        >
                          {st.replace("_", " ")}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#A9B8D0] mb-2">
                      Preferred Bowling Rotation Priority
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {bowlers.map((b) => {
                        const idx = rotation.indexOf(b.id);
                        return (
                          <button
                            key={b.id}
                            type="button"
                            disabled={!canEdit}
                            onClick={() => toggleRotation(b.id)}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                              idx >= 0
                                ? "border-[#3B82F6] bg-[#2563EB]/20 text-white"
                                : "border-[rgba(148,163,184,0.16)] bg-[#09152B] text-[#A9B8D0]"
                            }`}
                          >
                            {idx >= 0 ? `#${idx + 1} ` : ""}
                            {b.fullName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
