"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseProgress, readSaved, subscribe } from "@/lib/progress";

export function useProgress() {
  const saved = useSyncExternalStore(subscribe, readSaved, () => "{}");
  return useMemo(() => parseProgress(saved), [saved]);
}
