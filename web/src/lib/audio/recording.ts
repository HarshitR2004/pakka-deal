import type { MicFrame } from "./mic";
import { MIC_RATE, toSource } from "./pcm";

/** The player's side of one round. It lives in memory only and is gone when the tab closes. */
export class Recording {
  private frames: MicFrame[] = [];

  add(frame: MicFrame) {
    this.frames.push(frame);
  }

  clear() {
    this.frames = [];
  }

  play({ start_ms, end_ms }: { start_ms: number; end_ms: number }) {
    const toSample = (ms: number) => Math.round((ms * MIC_RATE) / 1000);
    const samples = this.frames.flatMap((frame) => Array.from(frame)).slice(toSample(start_ms), toSample(end_ms));
    if (samples.length === 0) return;
    const context = new AudioContext();
    const source = toSource(context, Int16Array.from(samples), MIC_RATE);
    source.onended = () => void context.close();
    source.start();
  }
}
