import { TypedLine } from "@/components/round/TypedLine";
import { Button } from "@/components/ui/Button";
import { MicPanel } from "@/components/ui/MicPanel";
import type { Text } from "@/content/text";
import type { useMic } from "@/hooks/useMic";
import type { RoundState } from "@/hooks/useRound";
import { useText } from "@/hooks/useText";
import { useTyping } from "@/hooks/useTyping";
import { fill, rupees } from "@/lib/format";
import type { HesitantMoment } from "@/lib/protocol";
import { Bubble } from "./Bubble";

function verdict({ again, price, trouble }: RoundState, text: Text["again"]) {
  if (trouble === "refused") return text.refused;
  if (trouble) return text.lost;
  if (again === "firm") return fill(text.firm, { PRICE: rupees(price) });
  if (again === "unsure") return text.unsure;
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
  const text = useText();
  const { status, meterRef } = mic;
  const typing = useTyping();
  const { again, phase, sellerLine, trouble } = state;
  const live = again === "live";
  const result = verdict(state, text.again);

  return (
    <section ref={meterRef} className="rounded-lg border-2 border-dashed border-haldi px-5 pt-4 pb-5">
      <h3 className="text-lg font-semibold">{text.again.title}</h3>
      <p className="font-sign text-3xl leading-snug text-haldi">
        {moment.say}
      </p>
      <div aria-live="polite" className="mt-3 flex flex-col gap-3 text-lg">
        {live && <p className="font-semibold">{text.status[phase]}</p>}
        {sellerLine && again !== "untried" && phase !== "player_talking" && <Bubble who="seller">{sellerLine.text}</Bubble>}
        {result && <p className="font-semibold">{result}</p>}
      </div>
      {live || status === "blocked" ? (
        <div className="mt-3 flex flex-col gap-3">
          <MicPanel status={status} onStart={() => onSayAgain(moment.again_id)} />
          {live && typing && !state.hasVoice && <TypedLine onSay={onSay} />}
        </div>
      ) : (
        again !== "firm" &&
        trouble !== "refused" && (
          <Button onClick={() => onSayAgain(moment.again_id)} className="mt-3">
            {text.again.button}
          </Button>
        )
      )}
    </section>
  );
}
