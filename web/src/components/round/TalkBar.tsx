import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import type { RoundState } from "@/hooks/useRound";
import { rupees } from "@/lib/format";
import type { ClientMessage } from "@/lib/protocol";

interface TalkBarProps {
  state: RoundState;
  send: (message: ClientMessage) => void;
}

/** Backup controls for when the mic can't be used: a suggested line, typing, and the two big decisions. */
export function TalkBar({ state, send }: TalkBarProps) {
  const { phase, price, hint } = state;

  if (phase === "choice") {
    return (
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => send({ type: "choice", pick: "go_back" })}>Go back at {rupees(price)}</Button>
        <Button tone="malai" onClick={() => send({ type: "choice", pick: "leave" })}>
          Leave for good
        </Button>
      </div>
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const text = String(new FormData(form).get("line")).trim();
    if (!text) return;
    send({ type: "say", text });
    form.reset();
  }

  const [before, after] = hint?.text.split("{SAY}") ?? [];
  const away = phase === "walked_away";
  return (
    <div className="flex flex-col gap-4">
      {hint && (
        <button
          type="button"
          onClick={() => send({ type: "say", text: hint.say })}
          className="animate-pop rounded-lg border-2 border-dashed border-haldi px-4 pt-2.5 pb-2 text-left text-lg"
        >
          {before}
          <strong className="text-haldi">&ldquo;{hint.say}&rdquo;</strong>
          {after}
        </button>
      )}
      <form onSubmit={submit} className="flex gap-2">
        <input
          name="line"
          autoComplete="off"
          maxLength={160}
          aria-label="Type what you want to say"
          placeholder={away ? "Shh…" : "Bhaiya, thoda kam karo…"}
          className="min-h-12 min-w-0 flex-1 rounded-lg bg-malai px-4 pt-1 text-lg text-neel placeholder:text-neel/65"
        />
        <Button type="submit" tone="haldi">
          Say it
        </Button>
      </form>
      <div className={`grid grid-cols-2 gap-3 transition-opacity ${away ? "pointer-events-none opacity-0" : ""}`} inert={away}>
        <Button tone="mor" onClick={() => send({ type: "walk_away_tapped" })}>
          Walk away
        </Button>
        <Button onClick={() => send({ type: "accept_tapped" })}>Pakka! {rupees(price)}</Button>
      </div>
    </div>
  );
}
