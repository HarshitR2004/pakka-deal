"use client";

import { LEVELS } from "@/content/levels";
import { useProgress } from "@/hooks/useProgress";
import { isOpen } from "@/lib/progress";
import { LevelStall } from "./LevelStall";

export function Bazaar() {
  const progress = useProgress();
  return (
    <ol className="grid gap-y-0 lg:grid-cols-3 lg:grid-rows-[auto_auto_1fr]">
      {LEVELS.map((level) => (
        <LevelStall key={level.id} level={level} open={isOpen(level, progress)} best={progress[level.id]} />
      ))}
    </ol>
  );
}
