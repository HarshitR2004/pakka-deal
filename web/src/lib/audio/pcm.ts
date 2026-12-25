export const MIC_RATE = 16_000;
export const SELLER_RATE = 24_000;

/** Prepares 16-bit mono samples to be played at their own rate. */
export function toSource(context: AudioContext, samples: Int16Array, rate: number) {
  const buffer = context.createBuffer(1, samples.length, rate);
  buffer.copyToChannel(Float32Array.from(samples, (sample) => sample / 32768), 0);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  return source;
}
