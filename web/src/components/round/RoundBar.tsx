import { Button } from "@/components/ui/Button";
import { MicPanel } from "@/components/ui/MicPanel";
import type { MicStatus } from "@/hooks/useMic";
import type { RoundState } from "@/hooks/useRound";
import { useText } from "@/hooks/useText";
import { useTyping } from "@/hooks/useTyping";
import { fill, rupees } from "@/lib/format";
import type { Phase } from "@/lib/protocol";
import { BigMic } from "./BigMic";
import { Prompt } from "./Prompt";
import { TypedLine } from "./TypedLine";

interface RoundBarProps {
  state: RoundState;
  phase: Phase;
  mic: MicStatus;
  onOpenMic: () => void;
  captions: boolean;
  onToggleCaptions: () => void;
  onBuy: () => void;
  onSay: (text: string) => void;
}

/** During a round: whose turn it is and what to say, the mic, and the button that closes the deal. */
export function RoundBar({ state, phase, mic, onOpenMic, captions, onToggleCaptions, onBuy, onSay }: RoundBarProps) {
  const text = useText();
  const typing = useTyping();
  return (
    <div className="mx-auto grid w-full max-w-6xl grow animate-turn-up grid-cols-[1fr_auto_1fr] items-center gap-5 rounded-t-3xl border-3 border-b-0 border-malai bg-neel px-6 py-2.5 text-malai">
      <div>
        <div className="flex flex-wrap items-baseline gap-x-4">
          <h1 role="status" className="font-sign text-2xl leading-tight text-haldi">
            {text.status[phase]}
          </h1>
          <button
            type="button"
            aria-pressed={captions}
            onClick={onToggleCaptions}
            className="font-semibold underline underline-offset-4"
          >
            {captions ? text.captionsOn : text.captionsOff}
          </button>
        </div>
        {!captions && phase === "seller_talking" ? <p className="leading-snug">{text.listen}</p> : <Prompt {...state} />}
      </div>
      <BigMic phase={phase} />
      <div className="flex flex-col gap-2">
        <Button onClick={onBuy} disabled={!state.canBuy} className="w-full">
          <span key={state.price} className="inline-block animate-pop pt-1 text-2xl">
            {fill(text.buy, { PRICE: rupees(state.price) })}
          </span>
        </Button>
        {typing && !state.hasVoice && <TypedLine onSay={onSay} />}
        {mic !== "on" && <MicPanel status={mic} onStart={onOpenMic} />}
        {!state.hasVoice && !typing && (
          <p>The voice server isn&apos;t connected yet, so the seller can&apos;t hear you.</p>
        )}
      </div>
    </div>
  );
}
