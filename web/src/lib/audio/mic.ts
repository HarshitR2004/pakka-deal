import { MIC_RATE } from "./pcm";

export type MicFrame = Int16Array<ArrayBuffer>;

/** Opens the mic and passes on every 100 ms frame. Resolves to a function that closes it. */
export async function openMic(onFrame: (frame: MicFrame) => void) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
  });
  const context = new AudioContext({ sampleRate: MIC_RATE });
  const close = () => {
    stream.getTracks().forEach((track) => track.stop());
    void context.close();
  };
  try {
    await context.audioWorklet.addModule("/mic-worklet.js");
    const frames = new AudioWorkletNode(context, "mic-frames", { numberOfOutputs: 0 });
    frames.port.onmessage = ({ data }: MessageEvent<MicFrame>) => onFrame(data);
    context.createMediaStreamSource(stream).connect(frames);
  } catch (error) {
    close();
    throw error;
  }
  return close;
}

/** Loudness of a frame from 0 to 1, stretched so normal speech fills most of the meter. */
export function loudness(frame: MicFrame) {
  const power = frame.reduce((sum, sample) => sum + (sample / 32768) ** 2, 0) / frame.length;
  return Math.min(1, Math.sqrt(power) * 6);
}
