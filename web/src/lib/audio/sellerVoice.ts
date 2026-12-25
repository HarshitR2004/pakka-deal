import { SELLER_RATE, toSource } from "./pcm";

/** Plays the seller's lines as their audio arrives, and reports when each one has been heard in full. */
export class SellerVoice {
  private readonly context = new AudioContext();
  private readonly playing = new Set<AudioBufferSourceNode>();
  private line: string | null = null;
  private complete = false;
  private endsAt = 0;

  constructor(private readonly onDone: (lineId: string) => void) {}

  startLine(lineId: string) {
    this.stop();
    this.line = lineId;
    this.complete = false;
  }

  play(audio: ArrayBuffer) {
    if (this.line === null || audio.byteLength < 2) return;
    const source = toSource(this.context, new Int16Array(audio, 0, audio.byteLength >> 1), SELLER_RATE);
    source.onended = () => {
      this.playing.delete(source);
      this.finishIfHeard();
    };
    this.playing.add(source);
    const startAt = Math.max(this.endsAt, this.context.currentTime);
    source.start(startAt);
    this.endsAt = startAt + source.buffer!.duration;
  }

  endLine() {
    this.complete = true;
    this.finishIfHeard();
  }

  stop() {
    this.line = null;
    this.playing.forEach((source) => {
      source.onended = null;
      source.stop();
    });
    this.playing.clear();
    this.endsAt = 0;
  }

  close() {
    this.stop();
    void this.context.close();
  }

  private finishIfHeard() {
    if (this.line === null || !this.complete || this.playing.size > 0) return;
    const heard = this.line;
    this.line = null;
    this.onDone(heard);
  }
}
