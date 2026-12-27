"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loudness, openMic, type MicFrame } from "@/lib/audio/mic";

export type MicStatus = "off" | "asking" | "on" | "blocked";

/** Opens the mic and writes its loudness (0 to 1) to the `--level` CSS variable of `meterRef`, for everything inside it. */
export function useMic(onFrame?: (frame: MicFrame) => void) {
  const [status, setStatus] = useState<MicStatus>("off");
  const meterRef = useRef<HTMLDivElement>(null);
  const close = useRef<(() => void) | null>(null);
  const mounted = useRef(true);

  const release = useCallback(() => {
    close.current?.();
    close.current = null;
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      release();
    };
  }, [release]);

  /** Resolves to true once the mic is open. */
  async function start() {
    if (close.current) return true;
    setStatus("asking");
    try {
      const closeMic = await openMic((frame) => {
        meterRef.current?.style.setProperty("--level", loudness(frame).toFixed(2));
        onFrame?.(frame);
      });
      if (!mounted.current) {
        closeMic();
        return false;
      }
      close.current = closeMic;
      setStatus("on");
      return true;
    } catch {
      if (mounted.current) setStatus("blocked");
      return false;
    }
  }

  function stop() {
    release();
    setStatus("off");
  }

  return { status, start, stop, meterRef };
}
