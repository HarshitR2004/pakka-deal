import { PLAYERS, type PlayerId } from "@/content/players";
import { savedText } from "@/lib/saved";
import { useSaved } from "./useSaved";

const savedPlayer = savedText("pakka-deal-player", PLAYERS[0]);

/** The character the player has picked, the same at every stall. */
export function usePlayer(): [PlayerId, (id: PlayerId) => void] {
  const saved = useSaved(savedPlayer);
  return [PLAYERS.find((id) => id === saved) ?? PLAYERS[0], savedPlayer.write];
}
