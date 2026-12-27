import type { RoundState } from "@/hooks/useRound";
import { useText } from "@/hooks/useText";
import { fill, rupees } from "@/lib/format";

/** What to do next. {SAY} in the text is a line for the player to read aloud. */
export function Prompt({ phase, price, hint, leave }: RoundState) {
  const text = useText();
  const choosing = phase === "choice";
  const prompt = choosing ? text.choice : hint && text.hints[hint.kind];
  if (!prompt) return null;
  const [before, after] = fill(prompt, { PRICE: rupees(price) }).split("{SAY}");

  return (
    <p className="animate-pop mt-1 rounded-lg border-2 border-dashed border-haldi px-3 pt-1.5 pb-1 text-lg leading-snug">
      {before}
      {after !== undefined && (
        <>
          <strong className="text-haldi">&ldquo;{choosing ? leave : hint?.say}&rdquo;</strong>
          {after}
        </>
      )}
    </p>
  );
}
