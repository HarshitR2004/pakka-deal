import type { RoundConnection, ServerMessage } from "@/lib/protocol";
import { openVoiceRound } from "@/lib/voiceServer";
import { openMockRound } from "@/mock/seller";

const url = process.env.NEXT_PUBLIC_ROUND_URL;

/** The full address. Online it is given as a path, on the same host as the page. */
function socketAddress(url: string): string {
  const address = new URL(url, window.location.href);
  address.protocol = address.protocol.replace("http", "ws");
  return address.href;
}

/** Uses the voice server when its address is set, and the stand-in seller until then. */
export function openRound(onMessage: (message: ServerMessage) => void): RoundConnection {
  return url ? openVoiceRound(socketAddress(url), onMessage) : openMockRound(onMessage);
}
