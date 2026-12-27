import type { Expression } from "@/components/art/Face";
import { PlayerFigure, type Pose } from "@/components/art/PlayerFigure";
import { usePlayer } from "@/hooks/usePlayer";
import type { RoundState } from "@/hooks/useRound";

/** How the player's character takes what is happening. */
function reaction({ phase, sellerLine, was }: RoundState): { expression: Expression; pose: Pose } {
  if (phase === "choice") return { expression: "sad", pose: "rest" };
  if (phase === "waiting") return { expression: "neutral", pose: "talk" };
  if (phase === "seller_talking") {
    if (sellerLine?.id.startsWith("greeting")) return { expression: "shocked", pose: "shock" };
    if (was !== null) return { expression: "cheerful", pose: "cheer" };
  }
  return { expression: phase === "ready" ? "cheerful" : "neutral", pose: "rest" };
}

/** The player's character, who stands still while the road slides past. */
export function Player({ state, seated }: { state: RoundState; seated: boolean }) {
  const [player] = usePlayer();
  const { phase } = state;
  const speaking = phase === "waiting" || phase === "player_talking" || phase === "choice";
  return (
    <svg viewBox="-520 0 1040 560" aria-hidden className="scene pointer-events-none">
      <ellipse cx="258" cy="430" rx="72" ry="8" className="fill-neel" opacity="0.25" />
      <g transform="translate(258 223) scale(0.875)">
        <PlayerFigure player={player} seated={seated} talking={speaking ? "aloud" : false} {...reaction(state)} />
      </g>
    </svg>
  );
}
