import { useText } from "@/hooks/useText";
import { fill, rupees } from "@/lib/format";
import type { KeyMoment as Moment } from "@/lib/protocol";
import { Bubble } from "./Bubble";

/** The moment that decided the round, and what was said. */
export function KeyMoment({ moment }: { moment: Moment }) {
  const text = useText();
  const { title, reason } = text.moments[moment.kind];

  return (
    <section>
      <h2 className="font-sign text-3xl text-haldi lg:text-4xl">{title}</h2>
      <p className="mt-1 text-lg text-pretty">
        {moment.kind === "hesitant" ? fill(reason, { PRICE: rupees(moment.lost) }) : reason}
      </p>
      <ol className="mt-5 flex flex-col gap-3 text-lg">
        {moment.steps.map((step, i) => (
          <li key={i}>
            <Bubble who={step.who}>{step.text}</Bubble>
          </li>
        ))}
      </ol>
    </section>
  );
}
