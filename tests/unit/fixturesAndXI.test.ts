import { describe, expect, it } from "vitest";
import {
  generateIPL74Schedule,
  validateScheduleInvariants,
} from "@/features/fixtures/fixtureGenerator";
import { DEFAULT_GROUP_CONFIG, FRANCHISE_CONFIGS } from "@/config/franchises";
import { SEED_PLAYERS } from "@/config/seedPlayers";
import { validatePlayingXI } from "@/features/playing-xi/xiValidator";
import type { SquadPlayer } from "@/types/cricket";

describe("IPL 74-Match Fixture Generator", () => {
  it("generates exactly 70 league + 4 playoff matches with 14 games (7H/7A) per team", () => {
    const schedule = generateIPL74Schedule(DEFAULT_GROUP_CONFIG);
    const check = validateScheduleInvariants(schedule, FRANCHISE_CONFIGS);

    expect(check.valid).toBe(true);
    expect(check.totalMatches).toBe(74);
    expect(check.leagueMatches).toBe(70);

    for (const f of FRANCHISE_CONFIGS) {
      expect(check.perTeamCounts[f.code]).toEqual({
        total: 14,
        home: 7,
        away: 7,
      });
    }

    const playoffStages = schedule.slice(70).map((m) => m.stage);
    expect(playoffStages).toEqual([
      "QUALIFIER_1",
      "ELIMINATOR",
      "QUALIFIER_2",
      "FINAL",
    ]);
  });
});

describe("Playing XI Validator", () => {
  const cskSquad: SquadPlayer[] = SEED_PLAYERS.filter(
    (p) => p.franchiseCode === "CSK"
  ).map((p, idx) => ({
    ...p,
    id: `csk-${idx}`,
    squadPlayerId: `sq-${idx}`,
    franchiseId: "f-csk",
    isActive: true,
    ratingSource: "VIRTUAL_IPL_ESTIMATED_V1",
  }));

  it("rejects more than 4 overseas players", () => {
    const overseas = cskSquad.filter((p) => p.isOverseas);
    const domestic = cskSquad.filter((p) => !p.isOverseas);
    // CSK seed has 5 overseas players; pick all 5 + 6 domestic
    const eleven = [...overseas, ...domestic.slice(0, 11 - overseas.length)];
    if (overseas.length > 4) {
      const res = validatePlayingXI({
        squad: cskSquad,
        playerIds: eleven.map((p) => p.id),
        captainId: eleven[0].id,
        wicketkeeperId: eleven.find((p) => p.role === "WICKET_KEEPER")?.id ?? eleven[0].id,
        battingOrder: eleven.map((p) => p.id),
      });
      expect(res.valid).toBe(false);
      expect(res.errors.some((e) => e.includes("overseas"))).toBe(true);
    }
  });

  it("accepts a valid 11-player lineup with <=4 overseas, captain, WK, and >=5 bowlers", () => {
    const domestic = cskSquad.filter((p) => !p.isOverseas);
    const overseas = cskSquad.filter((p) => p.isOverseas).slice(0, 4);
    const eleven = [...domestic.slice(0, 7), ...overseas];
    const wk = eleven.find((p) => p.role === "WICKET_KEEPER")!;
    const res = validatePlayingXI({
      squad: cskSquad,
      playerIds: eleven.map((p) => p.id),
      captainId: eleven[0].id,
      wicketkeeperId: wk.id,
      battingOrder: eleven.map((p) => p.id),
    });
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
  });
});
