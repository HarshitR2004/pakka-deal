"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type MicStatus = "off" | "asking" | "on" | "blocked";

/** Opens the mic and writes its loudness (0 to 1) to the `--level` CSS variable of `meterRef`. */
export function useMic() {
  const [status, setStatus] = useState<MicStatus>("off");
  const meterRef = useRef<HTMLDivElement>(null);
  const release = useRef<(() => void) | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      release.current?.();
      release.current = null;
    };
  }, []);

  const start = useCallback(async () => {
    if (release.current) return;
    setStatus("asking");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } });
      if (!mounted.current) return stream.getTracks().forEach((track) => track.stop());
      release.current = watchLevel(stream, (level) => meterRef.current?.style.setProperty("--level", level.toFixed(2)));
      setStatus("on");
    } catch {
      if (mounted.current) setStatus("blocked");
    }
  }, []);

  return { status, start, meterRef };
}

function watchLevel(stream: MediaStream, onLevel: (level: number) => void) {
  const audio = new AudioContext();
  const analyser = audio.createAnalyser();
  audio.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  let frame = 0;

  const tick = () => {
    analyser.getFloatTimeDomainData(samples);
    const loudness = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
    onLevel(Math.min(1, loudness * 6));
    frame = requestAnimationFrame(tick);
  };
  tick();

  return () => {
    cancelAnimationFrame(frame);
    stream.getTracks().forEach((track) => track.stop());
    void audio.close();
  };
}
