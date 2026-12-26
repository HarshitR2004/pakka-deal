import { STATUS } from "@/components/round/Conversation";
import { TypedLine } from "@/components/round/TypedLine";
import { Button } from "@/components/ui/Button";
import { MicPanel } from "@/components/ui/MicPanel";
import type { useMic } from "@/hooks/useMic";
import type { RoundState } from "@/hooks/useRound";
import { useTyping } from "@/hooks/useTyping";
import { rupees } from "@/lib/format";
import type { HesitantMoment } from "@/lib/protocol";
import { Bubble } from "./Bubble";

function verdict({ again, price, trouble }: RoundState) {
  if (trouble === "refused") return "The seller has packed up, so you can't say this one again.";
  if (trouble) return "The seller didn't hear you. Try once more.";
  if (again === "firm") return `This time you meant it. In that moment, the seller would have come down to ${rupees(price)}.`;
  if (again === "unsure") return "Not quite. Say it just as it's written, like you mean it.";
  return null;
}

interface SayAgainProps {
  moment: HesitantMoment;
  state: RoundState;
  mic: ReturnType<typeof useMic>;
  onSayAgain: (id: string) => void;
  onSay: (text: string) => void;
}

/** The player's hesitant line in firm words, to say aloud and hear the seller give in. */
export function SayAgain({ moment, state, mic, onSayAgain, onSay }: SayAgainProps) {
  const typing = useTyping();
  const { again, phase, sellerLine, trouble } = state;
  const live = again === "live";
  const result = verdict(state);

  return (
    <section className="rounded-lg border-2 border-dashed border-haldi px-5 pt-4 pb-5">
      <h3 className="text-lg font-semibold">Now say it like you mean it:</h3>
      <p lang="hi" className="font-sign text-3xl leading-snug text-haldi">
        {moment.say}
      </p>
      <div aria-live="polite" className="mt-3 flex flex-col gap-3 text-lg">
        {live && <p className="font-semibold">{STATUS[phase]}</p>}
        {sellerLine && again !== "untried" && phase !== "player_talking" && <Bubble who="seller">{sellerLine.text}</Bubble>}
        {result && <p className="font-semibold">{result}</p>}
      </div>
      {live || mic.status === "blocked" ? (
        <div className="mt-3 flex flex-col gap-3">
          <MicPanel status={mic.status} meterRef={mic.meterRef} onStart={() => onSayAgain(moment.again_id)} />
          {live && typing && !state.hasVoice && <TypedLine onSay={onSay} />}
        </div>
      ) : (
        again !== "firm" &&
        trouble !== "refused" && (
          <Button onClick={() => onSayAgain(moment.again_id)} className="mt-3">
            Say it again
          </Button>
        )
      )}
    </section>
  );
}
