import { SellerVoice } from "@/lib/audio/sellerVoice";
import { isLast } from "@/lib/protocol";
import type { ClientMessage, RoundConnection, ServerMessage, Trouble } from "@/lib/protocol";

/** WebSocket close code for a level or a moment that the server doesn't have. */
const REFUSED = 1008;

/** Plays one round over a WebSocket: JSON messages and mic audio out, JSON messages and seller audio in. */
export function openVoiceRound(url: string, onMessage: (message: ServerMessage) => void): RoundConnection {
  const socket = new WebSocket(url);
  socket.binaryType = "arraybuffer";
  const waiting: ClientMessage[] = [];
  let opened = false;
  let over = false;

  const send = (message: ClientMessage) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
    else waiting.push(message);
  };
  const voice = new SellerVoice((line_id) => send({ type: "playback_done", line_id }));
  const finish = () => {
    over = true;
    voice.close();
    socket.close();
  };

  socket.onopen = () => {
    opened = true;
    waiting.splice(0).forEach(send);
  };
  socket.onclose = ({ code }) => {
    if (over) return;
    finish();
    const reason: Trouble = code === REFUSED ? "refused" : opened ? "lost" : "unreachable";
    onMessage({ type: "trouble", reason });
  };
  socket.onmessage = ({ data }: MessageEvent<string | ArrayBuffer>) => {
    if (over) return;
    if (typeof data !== "string") return voice.play(data);
    const message = JSON.parse(data) as ServerMessage;
    if (message.type === "line_started") voice.startLine(message.line_id);
    if (message.type === "line_ended") voice.endLine();
    if (message.type === "stop_audio") voice.stop();
    if (isLast(message)) finish();
    onMessage(message);
  };

  return {
    hasVoice: true,
    send,
    sendAudio: (frame) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(frame);
    },
    close: finish,
  };
}
