import { useMemo } from "react";
import { parseProgress, savedStars } from "@/lib/progress";
import { useSaved } from "./useSaved";

export function useProgress() {
  const saved = useSaved(savedStars);
  return useMemo(() => parseProgress(saved), [saved]);
}
