import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, afterAll } from "vitest";
import { LocalTournamentStore } from "@/lib/database/localStore";

const tempDbPath = path.join(os.tmpdir(), `vipl-test-${Date.now()}.db`);

afterAll(() => {
  for (const suffix of ["", "-wal", "-shm"]) {
    const f = `${tempDbPath}${suffix}`;
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }
});

describe("LocalTournamentStore Integration", () => {
  it("enforces host authority, idempotent deliveries, concurrency version check, and updates standings/stats on match completion", () => {
    const store = new LocalTournamentStore(tempDbPath);

    const host = store.authenticateUser("host@virtualipl.gg", "VirtualIPL@2026")!;
    const spectator = store.authenticateUser("spectator@virtualipl.gg", "VirtualIPL@2026")!;
    const cskOwner = store.authenticateUser("csk@virtualipl.gg", "VirtualIPL@2026")!;

    expect(host.role).toBe("MATCH_HOST");
    expect(spectator.role).toBe("SPECTATOR");
    expect(cskOwner.franchiseId).toBe("franchise-csk");

    // Spectator cannot start a match
    expect(() =>
      store.transitionMatchLifecycle({
        matchId: "match-1",
        actor: spectator,
        action: "START",
      })
    ).toThrow(/Match Host or Admin/);

    // Host starts match-1
    const started = store.transitionMatchLifecycle({
      matchId: "match-1",
      actor: host,
      action: "START",
    });
    expect(started.match.status).toBe("LIVE");
    expect(started.innings.length).toBe(1);

    // Advance one delivery with idempotency key
    const vBefore = started.match.version;
    const firstBall = store.advanceMatchDelivery({
      matchId: "match-1",
      actor: host,
      idempotencyKey: "idem-ball-1",
      expectedVersion: vBefore,
    });
    expect(firstBall.deduplicated).toBe(false);
    expect(firstBall.snapshot.match.version).toBe(vBefore + 1);

    // Repeating same idempotencyKey returns deduplicated without adding a second delivery
    const dupBall = store.advanceMatchDelivery({
      matchId: "match-1",
      actor: host,
      idempotencyKey: "idem-ball-1",
      expectedVersion: vBefore,
    });
    expect(dupBall.deduplicated).toBe(true);
    expect(dupBall.snapshot.innings[0].deliveries.length).toBe(1);

    // Stale expectedVersion triggers concurrency conflict
    expect(() =>
      store.advanceMatchDelivery({
        matchId: "match-1",
        actor: host,
        idempotencyKey: "idem-ball-2-stale",
        expectedVersion: vBefore,
      })
    ).toThrow(/CONCURRENCY_CONFLICT/);

    // Complete 1st innings delivery by delivery
    let snap = dupBall.snapshot;
    let guard = 0;
    while (snap.match.status === "LIVE" && guard < 200) {
      guard++;
      snap = store.advanceMatchDelivery({
        matchId: "match-1",
        actor: host,
        idempotencyKey: `inn1-${guard}`,
        expectedVersion: snap.match.version,
      }).snapshot;
    }
    expect(snap.match.status).toBe("INNINGS_BREAK");

    // Start 2nd innings and complete match
    snap = store.transitionMatchLifecycle({
      matchId: "match-1",
      actor: host,
      action: "START_SECOND_INNINGS",
      expectedVersion: snap.match.version,
    });
    expect(snap.match.status).toBe("LIVE");
    expect(snap.match.currentInnings).toBe(2);

    let guard2 = 0;
    while (snap.match.status === "LIVE" && guard2 < 200) {
      guard2++;
      snap = store.advanceMatchDelivery({
        matchId: "match-1",
        actor: host,
        idempotencyKey: `inn2-${guard2}`,
        expectedVersion: snap.match.version,
      }).snapshot;
    }
    expect(snap.match.status).toBe("COMPLETED");
    expect(snap.result).not.toBeNull();

    // Standings & Player Tournament Stats should reflect real match totals
    const standings = store.getStandings();
    const playedTeams = standings.filter((s) => s.played === 1);
    expect(playedTeams.length).toBe(2);
    expect(playedTeams.some((s) => s.points === 2)).toBe(true);

    const awards = store.getAwards();
    const orangeCap = awards.find((a) => a.awardKey === "ORANGE_CAP");
    expect(orangeCap?.playerId).not.toBeNull();
  });
});
