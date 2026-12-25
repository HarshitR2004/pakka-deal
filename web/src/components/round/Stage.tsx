import Link from "next/link";
import { Stall } from "@/components/art/Stall";
import { Toran } from "@/components/art/Toran";
import { PriceTag } from "@/components/ui/PriceTag";
import type { Level } from "@/content/levels";
import type { RoundState } from "@/hooks/useRound";

/** The seller's side. Walking away makes the stall shrink into the dusk until someone breaks the silence. */
export function Stage({ level, state }: { level: Level; state: RoundState }) {
  const away = state.phase === "walked_away" || state.phase === "choice";
  const calledBack = state.sellerLine?.id === "callback" && state.phase === "seller_talking";

  return (
    <section
      aria-label={`${level.title}'s stall`}
      className={`relative flex flex-col overflow-hidden transition-colors duration-1000 ${away ? "bg-[#0e0833]" : "bg-haldi"}`}
    >
      <Toran className={`transition-opacity duration-1000 ${away ? "opacity-25" : ""}`} />
      <div className="absolute inset-x-0 top-14 z-10 flex items-start justify-between gap-4 px-5 pt-2">
        <Link
          href="/"
          className={`rounded font-semibold underline underline-offset-4 ${away ? "text-malai" : "text-neel"}`}
        >
          Leave stall
        </Link>
        <p className={`text-right leading-snug font-semibold ${away ? "text-malai" : "text-neel"}`}>{level.item}</p>
      </div>

      <div className="flex flex-1 items-end justify-center px-6 pt-10">
        <div
          className={`w-full max-w-[min(20rem,34dvh)] origin-bottom transition duration-1000 ease-out lg:max-w-[min(38rem,74dvh)] ${
            away ? "scale-60 opacity-60 saturate-50" : ""
          }`}
        >
          <Stall level={level} talking={state.phase === "seller_talking"}>
            <PriceTag key={state.price} amount={state.price} />
          </Stall>
        </div>
      </div>
      <div aria-hidden className="kerb h-3 shrink-0" />

      {state.phase === "walked_away" && (
        <p className="absolute inset-x-0 top-[24%] animate-breathe text-center font-sign text-5xl text-malai lg:text-7xl">
          Stay quiet
        </p>
      )}
      {calledBack && (
        <p
          aria-hidden
          className="painted absolute inset-x-0 top-[22%] animate-pop lg:top-[11%] text-center text-5xl text-haldi [--shade:var(--color-sindoor)] lg:text-8xl"
        >
          <span className="inline-block -rotate-3 rounded-2xl bg-neel px-6 pt-3 lg:px-10 lg:pt-5">अरे, सुनिए!</span>
        </p>
      )}
    </section>
  );
}
