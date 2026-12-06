import { NextRequest } from "next/server";
import { getStore } from "@/lib/database/localStore";
import { matchPubSub, type MatchRealtimeEvent } from "@/lib/realtime/matchPubSub";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ matchId: string }> }
) {
  const { matchId } = await context.params;
  const store = getStore();
  let resolvedMatchId: string;
  try {
    resolvedMatchId = store.getOrCreateMatchForFixture(matchId);
  } catch {
    return new Response("Match not found", { status: 404 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          // Stream already closed
        }
      };

      // Send initial snapshot immediately upon subscription
      const initial = store.getMatchSnapshot(resolvedMatchId);
      send("match_state", {
        type: "MATCH_STATE",
        matchId: resolvedMatchId,
        version: initial.match.version,
        payload: initial,
        emittedAt: new Date().toISOString(),
      });

      const onUpdate = (evt: MatchRealtimeEvent) => {
        send("match_state", evt);
      };

      const channel = `match:${resolvedMatchId}`;
      matchPubSub.on(channel, onUpdate);

      const heartbeat = setInterval(() => {
        send("ping", { ts: Date.now() });
      }, 20000);

      req.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        matchPubSub.off(channel, onUpdate);
        try {
          controller.close();
        } catch {
          // Ignore double close
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
