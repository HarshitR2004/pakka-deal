"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseProgress, readSaved, subscribe } from "@/lib/progress";

export function useProgress() {
  const saved = useSyncExternalStore(subscribe, readSaved, () => "{}");
  return useMemo(() => parseProgress(saved), [saved]);
}

/** False while the page first loads, before the saved stars can be read. */
export const useProgressLoaded = () => useSyncExternalStore(subscribe, () => true, () => false);
