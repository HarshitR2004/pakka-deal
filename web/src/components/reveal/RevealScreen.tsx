import type { ReactNode } from "react";
import { Toran } from "@/components/art/Toran";
import { PlayerFigure } from "@/components/art/PlayerFigure";
import { SellerFigure } from "@/components/art/SellerFigure";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Stars } from "@/components/ui/Stars";
import { getLevel, levelPath, type Level } from "@/content/levels";
import type { Text } from "@/content/text";
import { usePlayer } from "@/hooks/usePlayer";
import { useText } from "@/hooks/useText";
import { shortOfThreeStars } from "@/lib/bargain";
import { fill, rupees } from "@/lib/format";
import type { Reveal } from "@/lib/protocol";
import { KeyMoment, type KeyMomentProps } from "./KeyMoment";
import { PriceTrack } from "./PriceTrack";

function headline({ outcome, stars }: Reveal, text: Text) {
  return outcome === "deal" ? text.wins[stars] : text[outcome];
}

/** The player's character celebrates a good deal and sulks over a bad one. */
function feeling({ stars }: Reveal) {
  if (stars >= 2) return { expression: "cheerful", pose: "cheer" } as const;
  return { expression: stars === 1 ? "neutral" : "sad", pose: "rest" } as const;
}

/** How close a deal came to 3 stars. Nothing to say after a perfect round or one without a deal. */
function nearMiss({ priceStep }: Level, { first_price, secret_price, final_price, stars }: Reveal, text: Text) {
  if (final_price === null || stars === 3) return null;
  return fill(text.nearMiss, { PRICE: rupees(shortOfThreeStars(first_price, secret_price, final_price, priceStep)) });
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
  const text = useText();
  const [player] = usePlayer();
  const { title, item } = text.sellers[level.seller];
  const next = getLevel(level.id + 1);
  const mood = text.moods[reveal.mood];
  const deal = reveal.final_price !== null;
  const missed = nearMiss(level, reveal, text);

  return (
    <div className="min-h-dvh bg-mor">
      <Toran />
      <main className="mx-auto grid max-w-6xl gap-x-14 gap-y-10 px-5 pt-6 pb-14 lg:grid-cols-[1.15fr_1fr] lg:items-start">
        <article className="bill relative bg-malai px-6 pt-7 pb-12 sm:px-10">
          <header className="flex items-center justify-between gap-4 border-b-2 border-dashed border-neel/40 pb-4">
            <p className="leading-tight font-semibold">
              {title}
              <br />
              {item}
            </p>
            <p
              className={`-rotate-12 animate-stamp rounded-md border-4 px-3 pt-2 font-sign text-3xl leading-none ${
                deal ? "border-mehndi text-mehndi" : "border-sindoor text-sindoor"
              }`}
            >
              {deal ? text.stamps.deal : text.stamps.noDeal}
            </p>
          </header>
          <div className="flex items-end justify-between gap-4 border-b-4 border-neel">
            <div className="self-center py-5">
              <h1 className="font-sign text-4xl leading-tight text-balance sm:text-5xl">{headline(reveal, text)}</h1>
              <Stars won={reveal.stars} animate className="mt-3 h-12" />
            </div>
            <svg viewBox="-88 -72 200 312" aria-hidden className="w-40 shrink-0 animate-pop overflow-visible sm:w-44">
              <PlayerFigure player={player} {...feeling(reveal)} />
            </svg>
          </div>
          <PriceTrack first={reveal.first_price} secret={reveal.secret_price} final={reveal.final_price} />
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
            {next ? (
              <ButtonLink href={levelPath(next)}>{fill(text.next, { SELLER: text.sellers[next.seller].title })}</ButtonLink>
            ) : (
              <ButtonLink href="/">{text.back}</ButtonLink>
            )}
            <Button onClick={onRetry} tone="haldi">
              {text.tryAgain}
            </Button>
            {missed && <p className="text-lg font-semibold">{missed}</p>}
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
              <h2 className="font-sign text-3xl text-haldi">{mood.name}</h2>
              <p className="text-lg">{mood.clue}</p>
              <p className="mt-2 text-lg font-semibold">{mood.tactic}</p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
