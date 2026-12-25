import type { RoundState } from "@/hooks/useRound";

const STATUS: Record<RoundState["phase"], string> = {
  ready: "",
  seller_talking: "The seller is talking",
  waiting: "Your turn",
  player_talking: "The seller is thinking it over",
  walked_away: "Wait for it…",
  choice: "No callback this time",
};

interface ConversationProps {
  state: RoundState;
  captions: boolean;
  onToggleCaptions: () => void;
}

export function Conversation({ state, captions, onToggleCaptions }: ConversationProps) {
  const { phase, sellerLine, playerLine } = state;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <h1 role="status" className="font-sign text-2xl text-haldi lg:text-3xl">
          {STATUS[phase]}
        </h1>
        <button
          type="button"
          aria-pressed={captions}
          onClick={onToggleCaptions}
          className="min-h-11 shrink-0 font-semibold underline underline-offset-4"
        >
          Captions {captions ? "on" : "off"}
        </button>
      </div>
      <div className="mt-1 flex min-h-29 flex-col justify-end gap-3 text-lg">
        {playerLine && (
          <p className="max-w-[85%] self-end rounded-2xl rounded-br-none bg-mor px-4 pt-2.5 pb-2">
            <span className="sr-only">You said: </span>
            {playerLine}
          </p>
        )}
        {captions
          ? sellerLine &&
            phase !== "player_talking" &&
            phase !== "walked_away" &&
            phase !== "choice" && (
              <p
                key={`${sellerLine.id}-${sellerLine.text}`}
                lang="hi"
                className="max-w-[85%] self-start rounded-2xl rounded-bl-none bg-malai px-4 pt-2.5 pb-2 text-neel"
              >
                {sellerLine.text}
              </p>
            )
          : phase === "seller_talking" && <p>Listen to how they say it. That tells you their mood.</p>}
      </div>
    </div>
  );
}
