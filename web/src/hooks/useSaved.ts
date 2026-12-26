import { useSyncExternalStore } from "react";
import type { savedText } from "@/lib/saved";

export const useSaved = ({ subscribe, read, fallback }: ReturnType<typeof savedText>) =>
  useSyncExternalStore(subscribe, read, fallback);
