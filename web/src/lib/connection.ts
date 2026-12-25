import type { RoundConnection, ServerMessage } from "@/lib/protocol";
import { openMockRound } from "@/mock/seller";

/** The one place to swap when the backend is ready: return a WebSocket to /ws/round instead. */
export function openRound(onMessage: (message: ServerMessage) => void): RoundConnection {
  return openMockRound(onMessage);
}
