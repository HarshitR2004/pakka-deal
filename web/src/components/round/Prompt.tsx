import type { RoundState } from "@/hooks/useRound";
import { rupees } from "@/lib/format";

/** A line to try, read aloud by the player. */
const Line = ({ children }: { children: string }) => <strong className="text-haldi">&ldquo;{children}&rdquo;</strong>;

export function Prompt({ phase, price, hint }: RoundState) {
  const [before, after] = hint?.text.split("{SAY}") ?? [];
  if (phase !== "choice" && !hint) return null;

  return (
    <p className="animate-pop rounded-lg border-2 border-dashed border-haldi px-4 pt-3 pb-2 text-xl">
      {phase === "choice" ? (
        <>
          Press Buy to take it at {rupees(price)}, or say <Line>Rehne do</Line> to leave.
        </>
      ) : (
        hint && (
          <>
            {before}
            {after !== undefined && <Line>{hint.say}</Line>}
            {after}
          </>
        )
      )}
    </p>
  );
}
