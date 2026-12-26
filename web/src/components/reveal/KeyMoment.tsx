"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useText } from "@/hooks/useText";
import { fill, rupees } from "@/lib/format";
import type { KeyMoment as Moment } from "@/lib/protocol";
import { Bubble } from "./Bubble";

export interface KeyMomentProps {
  moment: Moment;
  /** Plays the player's own voice, when the server says which part of the recording matters. */
  onReplay: (clip: NonNullable<Moment["clip"]>) => void;
}

/** The moment that decided the round, stepped through line by line. */
export function KeyMoment({ moment, onReplay }: KeyMomentProps) {
  const text = useText();
  const { title, reason } = text.moments[moment.kind];
  const [playing, setPlaying] = useState<number | null>(null);

  useEffect(() => {
    if (playing === null) return;
    const last = playing === moment.steps.length - 1;
    const timer = setTimeout(() => setPlaying(last ? null : playing + 1), moment.steps[playing].seconds * 1000);
    return () => clearTimeout(timer);
  }, [playing, moment.steps]);

  function replay() {
    if (moment.clip) onReplay(moment.clip);
    setPlaying(0);
  }

  return (
    <section>
      <h2 className="font-sign text-3xl text-haldi lg:text-4xl">{title}</h2>
      <p className="mt-1 text-lg text-pretty">
        {moment.kind === "hesitant" ? fill(reason, { PRICE: rupees(moment.lost) }) : reason}
      </p>
      <ol className="my-5 flex flex-col gap-3 text-lg">
        {moment.steps.map((step, i) => (
          <li
            key={i}
            className={`transition-opacity duration-300 ${playing === null || playing === i ? "" : "opacity-30"}`}
          >
            <Bubble who={step.who}>{step.text}</Bubble>
          </li>
        ))}
      </ol>
      <Button tone="malai" onClick={replay} disabled={playing !== null}>
        {playing === null ? text.replay : text.replaying}
      </Button>
    </section>
  );
}
