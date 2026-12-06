import { EventEmitter } from "node:events";
import type { MatchStateSnapshot } from "@/types/cricket";

export interface MatchRealtimeEvent {
  type: "MATCH_STATE";
  matchId: string;
  version: number;
  payload: MatchStateSnapshot;
  emittedAt: string;
}

class MatchPubSub extends EventEmitter {
  emitMatchUpdate(snapshot: MatchStateSnapshot) {
    const evt: MatchRealtimeEvent = {
      type: "MATCH_STATE",
      matchId: snapshot.match.id,
      version: snapshot.match.version,
      payload: snapshot,
      emittedAt: new Date().toISOString(),
    };
    this.emit(`match:${snapshot.match.id}`, evt);
    this.emit("tournament:update", {
      matchId: snapshot.match.id,
      status: snapshot.match.status,
      emittedAt: evt.emittedAt,
    });
  }
}

const globalForPubSub = globalThis as unknown as {
  __viplPubSub?: MatchPubSub;
};

export const matchPubSub: MatchPubSub =
  globalForPubSub.__viplPubSub ??
  (() => {
    const bus = new MatchPubSub();
    bus.setMaxListeners(200);
    globalForPubSub.__viplPubSub = bus;
    return bus;
  })();
