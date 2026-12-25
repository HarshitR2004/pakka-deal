import type { RoundConnection, ServerMessage } from "@/lib/protocol";
import { openVoiceRound } from "@/lib/voiceServer";
import { openMockRound } from "@/mock/seller";

const url = process.env.NEXT_PUBLIC_ROUND_URL;

/** Uses the voice server when its address is set, and the stand-in seller until then. */
export function openRound(onMessage: (message: ServerMessage) => void): RoundConnection {
  return url ? openVoiceRound(url, onMessage) : openMockRound(onMessage);
}
