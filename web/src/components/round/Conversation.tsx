import { Spoken } from "@/components/ui/Spoken";
import type { RoundState } from "@/hooks/useRound";
import { useText } from "@/hooks/useText";

interface ConversationProps {
  state: RoundState;
  captions: boolean;
  onToggleCaptions: () => void;
}

export function Conversation({ state, captions, onToggleCaptions }: ConversationProps) {
  const text = useText();
  const { phase, sellerLine, playerLine } = state;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <h1 role="status" className="font-sign text-2xl text-haldi lg:text-3xl">
          {text.status[phase]}
        </h1>
        <button
          type="button"
          aria-pressed={captions}
          onClick={onToggleCaptions}
          className="min-h-11 shrink-0 font-semibold underline underline-offset-4"
        >
          {captions ? text.captionsOn : text.captionsOff}
        </button>
      </div>
      <div className="mt-1 flex min-h-29 flex-col justify-end gap-3 text-lg">
        {playerLine && (
          <p className="max-w-[85%] self-end rounded-2xl rounded-br-none bg-mor px-4 pt-2.5 pb-2">
            <span className="sr-only">{text.you}: </span>
            {playerLine}
          </p>
        )}
        {captions
          ? sellerLine &&
            phase !== "player_talking" && (
              <p
                key={`${sellerLine.id}-${sellerLine.text}`}
                className="max-w-[85%] self-start rounded-2xl rounded-bl-none bg-malai px-4 pt-2.5 pb-2 text-neel"
              >
                <Spoken>{sellerLine.text}</Spoken>
              </p>
            )
          : phase === "seller_talking" && <p>{text.listen}</p>}
      </div>
    </div>
  );
}
