"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { KEY_MOMENTS } from "@/content/reveal";
import type { MomentStep, Reveal } from "@/lib/protocol";

/** Plays the deciding moment back. The player's recording can be attached to the same steps later. */
export function KeyMoment({ moment }: { moment: Reveal["key_moment"] }) {
  const { title, reason } = KEY_MOMENTS[moment.kind];
  const [playing, setPlaying] = useState<number | null>(null);

  useEffect(() => {
    if (playing === null) return;
    const last = playing === moment.steps.length - 1;
    const timer = setTimeout(() => setPlaying(last ? null : playing + 1), moment.steps[playing].seconds * 1000);
    return () => clearTimeout(timer);
  }, [playing, moment.steps]);

  return (
    <section>
      <h2 className="font-sign text-3xl text-haldi lg:text-4xl">{title}</h2>
      <p className="mt-1 text-lg text-pretty">{reason}</p>
      <ol className="my-5 flex flex-col gap-3 text-lg">
        {moment.steps.map((step, i) => (
          <li
            key={i}
            className={`transition-opacity duration-300 ${playing === null || playing === i ? "" : "opacity-30"}`}
          >
            <Step step={step} />
          </li>
        ))}
      </ol>
      <Button tone="malai" onClick={() => setPlaying(0)} disabled={playing !== null}>
        {playing === null ? "Replay the moment" : "Replaying…"}
      </Button>
    </section>
  );
}

function Step({ step }: { step: MomentStep }) {
  const you = step.who === "you";
  return (
    <p
      className={`w-fit max-w-[85%] rounded-2xl px-4 pt-2.5 pb-2 ${
        you ? "ml-auto rounded-br-none bg-rani" : "rounded-bl-none bg-malai text-neel"
      }`}
    >
      <span className="block text-sm font-semibold">{you ? "You" : "Seller"}</span>
      {step.text}
    </p>
  );
}
