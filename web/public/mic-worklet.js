/** Cuts the mic into 100 ms frames of 16-bit samples. Runs on the audio thread at 16 kHz. */
const FRAME_SAMPLES = 1600;

class MicFrames extends AudioWorkletProcessor {
  frame = new Int16Array(FRAME_SAMPLES);
  filled = 0;

  process([[samples]]) {
    for (const sample of samples ?? []) {
      this.frame[this.filled++] = Math.max(-1, Math.min(1, sample)) * 32767;
      if (this.filled === FRAME_SAMPLES) {
        this.port.postMessage(this.frame, [this.frame.buffer]);
        this.frame = new Int16Array(FRAME_SAMPLES);
        this.filled = 0;
      }
    }
    return true;
  }
}

registerProcessor("mic-frames", MicFrames);
