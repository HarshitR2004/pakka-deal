import type { ReactNode } from "react";
import { Toran } from "@/components/art/Toran";
import { SellerFigure } from "@/components/art/SellerFigure";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Stars } from "@/components/ui/Stars";
import { LEVELS, type Level } from "@/content/levels";
import { MOODS } from "@/content/reveal";
import { useProgress } from "@/hooks/useProgress";
import { shortOfThreeStars } from "@/lib/bargain";
import { rupees } from "@/lib/format";
import { isOpen } from "@/lib/progress";
import type { Reveal } from "@/lib/protocol";
import { KeyMoment, type KeyMomentProps } from "./KeyMoment";
import { PriceTrack } from "./PriceTrack";

const WINS = ["You paid the full price", "You got a discount", "You bargained well", "You nailed the bargain"];

function headline({ outcome, stars }: Reveal) {
  if (outcome === "offended") return "The seller sent you off";
  if (outcome === "left") return "You left without a deal";
  return WINS[stars];
}

/** How close a deal came to 3 stars. Nothing to say after a perfect round or one without a deal. */
function nearMiss({ priceStep }: Level, { first_price, secret_price, final_price, stars }: Reveal) {
  if (final_price === null || stars === 3) return null;
  return `${rupees(shortOfThreeStars(first_price, secret_price, final_price, priceStep))} less would have been 3 stars.`;
}

interface RevealScreenProps {
  level: Level;
  reveal: Reveal;
  onRetry: () => void;
  onReplay: KeyMomentProps["onReplay"];
  /** Sits under the key moment. */
  children?: ReactNode;
}

export function RevealScreen({ level, reveal, onRetry, onReplay, children }: RevealScreenProps) {
  const progress = useProgress();
  const next = LEVELS.find(({ id }) => id === level.id + 1);
  const mood = MOODS[reveal.mood];
  const deal = reveal.final_price !== null;
  const missed = nearMiss(level, reveal);

  return (
    <div className="min-h-dvh bg-mor">
      <Toran />
      <main className="mx-auto grid max-w-6xl gap-x-14 gap-y-10 px-5 pt-6 pb-14 lg:grid-cols-[1.15fr_1fr] lg:items-start">
        <article className="bill relative bg-malai px-6 pt-7 pb-12 sm:px-10">
          <header className="flex items-center justify-between gap-4 border-b-2 border-dashed border-neel/40 pb-4">
            <p className="leading-tight font-semibold">
              {level.title}
              <br />
              {level.item}
            </p>
            <p
              lang="hi"
              className={`-rotate-12 animate-stamp rounded-md border-4 px-3 pt-2 font-sign text-3xl leading-none ${
                deal ? "border-mehndi text-mehndi" : "border-sindoor text-sindoor"
              }`}
            >
              {deal ? "पक्का" : "रद्द"}
            </p>
          </header>
          <h1 className="mt-6 font-sign text-4xl leading-tight text-balance sm:text-5xl">{headline(reveal)}</h1>
          <Stars won={reveal.stars} animate className="mt-3 h-12" />
          <PriceTrack first={reveal.first_price} secret={reveal.secret_price} final={reveal.final_price} />
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
            <Button onClick={onRetry}>Try again</Button>
            {missed && <p className="text-lg font-semibold">{missed}</p>}
            {next && !next.comingSoon && isOpen(next, progress) ? (
              <ButtonLink href={`/play/${next.id}/`} tone="haldi">
                Next: {next.title}
              </ButtonLink>
            ) : (
              <ButtonLink href="/" tone="haldi">
                Back to the bazaar
              </ButtonLink>
            )}
          </div>
        </article>

        <div className="flex flex-col gap-9 text-malai">
          <KeyMoment moment={reveal.key_moment} onReplay={onReplay} />
          {children}
          <section className="flex items-center gap-5">
            <svg viewBox="-62 -62 124 124" aria-hidden className="w-32 shrink-0 rounded-full bg-haldi">
              <SellerFigure seller={level.seller} expression={reveal.mood} />
            </svg>
            <div>
              <h2 className="font-sign text-3xl text-haldi">{mood.name} seller</h2>
              <p className="text-lg">What gave it away: {mood.heard.toLowerCase()}.</p>
              <p className="mt-2 text-lg font-semibold">{mood.tactic}</p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
