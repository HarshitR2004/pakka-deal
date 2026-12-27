"use client";

import { PlayerFigure } from "@/components/art/PlayerFigure";
import { PLAYERS } from "@/content/players";
import { usePlayer } from "@/hooks/usePlayer";
import { useText } from "@/hooks/useText";

/** The six characters side by side on the street. The one that is picked steps forward and waves. */
export function CharacterPicker() {
  const text = useText();
  const [chosen, choose] = usePlayer();
  return (
    <fieldset className="relative mx-auto flex w-full max-w-6xl items-end justify-center gap-1 px-4">
      <legend className="sr-only">{text.pick}</legend>
      {PLAYERS.map((id) => {
        const picked = id === chosen;
        return (
          <label
            key={id}
            className="group relative flex min-w-0 flex-1 cursor-pointer flex-col items-center rounded-2xl has-focus-visible:outline-3 has-focus-visible:outline-sindoor"
          >
            <input
              type="radio"
              name="player"
              checked={picked}
              onChange={() => choose(id)}
              aria-label={`${text.players[id].name}. ${text.players[id].line}`}
              className="sr-only"
            />
            <svg
              viewBox="-100 -72 200 316"
              aria-hidden
              className={`block h-[min(32dvh,24rem)] w-full origin-bottom overflow-visible transition duration-300 ${
                picked ? "" : "scale-[0.82] group-hover:scale-[0.88]"
              }`}
            >
              <ellipse cy="236" rx="80" ry="9" className={picked ? "fill-malai" : "fill-neel"} opacity={picked ? 0.9 : 0.25} />
              <PlayerFigure player={id} expression={picked ? "cheerful" : "neutral"} pose={picked ? "cheer" : "rest"} />
            </svg>
            <span
              aria-hidden
              className={`relative z-10 -mt-1 rounded-lg border-3 border-neel px-2.5 pt-1.5 pb-0.5 text-center font-sign text-base leading-tight whitespace-nowrap xl:px-3 xl:text-lg indic:text-sm xl:indic:text-base transition-colors ${
                picked ? "bg-rani text-malai" : "bg-malai text-neel group-hover:bg-white"
              }`}
            >
              {text.players[id].name}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
