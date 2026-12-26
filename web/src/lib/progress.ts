import type { LevelId } from "@/content/levels";
import { savedText } from "./saved";

/** Best stars per level. A level that was finished with no discount is stored as 0. */
export type Progress = Partial<Record<LevelId, number>>;

export const savedStars = savedText("pakka-deal-stars", "{}");

export function parseProgress(saved: string): Progress {
  try {
    return JSON.parse(saved) ?? {};
  } catch {
    return {};
  }
}

export function saveStars(level: LevelId, stars: number) {
  const progress = parseProgress(savedStars.read());
  progress[level] = Math.max(progress[level] ?? 0, stars);
  savedStars.write(JSON.stringify(progress));
}
