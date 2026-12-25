import type { Level, LevelId } from "@/content/levels";

/** Best stars per level. A level that was finished with no discount is stored as 0. */
export type Progress = Partial<Record<LevelId, number>>;

const KEY = "pakka-deal-stars";
const listeners = new Set<() => void>();

export const readSaved = () => {
  try {
    return localStorage.getItem(KEY) ?? "{}";
  } catch {
    return "{}";
  }
};

export function parseProgress(saved: string): Progress {
  try {
    return JSON.parse(saved) ?? {};
  } catch {
    return {};
  }
}

export function saveStars(level: LevelId, stars: number) {
  const progress = parseProgress(readSaved());
  progress[level] = Math.max(progress[level] ?? 0, stars);
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Private windows can refuse storage. The round still counts on screen.
  }
  listeners.forEach((notify) => notify());
}

export function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

export const isOpen = ({ opensWith }: Level, progress: Progress) =>
  !opensWith || (progress[opensWith.level] ?? 0) >= opensWith.stars;
