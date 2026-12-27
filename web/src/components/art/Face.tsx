import type { Mood } from "@/lib/protocol";

export type Expression = Mood | "neutral" | "shocked" | "sad";

const BROWS: Record<Expression, string> = {
  neutral: "M-22-12q8-5 16-1M6-13q8-4 16 1",
  cheerful: "M-22-15q8-8 16-2M6-17q8-6 16 2",
  hurried: "M-22-13l16-6M6-19l16 6",
  grumpy: "M-22-17l17 8M5-9l17-8",
  shocked: "M-23-17q8-7 16-3M7-20q8-4 16 3",
  sad: "M-23-9l16-7M7-16l16 7",
};

const MOUTHS: Record<Expression, string> = {
  neutral: "M-9 22h18",
  cheerful: "M-13 18q13 17 26 0z",
  hurried: "M-7 19q7-5 14 0q-1 9-7 9t-7-9z",
  grumpy: "M-11 25q11-9 22 0",
  shocked: "M-7 24q0-8 7-8t7 8t-7 8t-7-8z",
  sad: "M-10 26q10-10 20 0",
};

const MOUTH_FILL: Partial<Record<Expression, string>> = { cheerful: "fill-malai", shocked: "fill-sindoor" };

interface FaceProps {
  expression: Expression;
  /** "aloud" follows the mic: the mouth opens as far as `--level`, the loudness, says. */
  talking: boolean | "aloud";
}

/** Drawn around the middle of the head. A seller's face stays neutral during a round, so it never gives the mood away. */
export function Face({ expression, talking }: FaceProps) {
  const wide = expression === "shocked";
  return (
    <g fill="none" className="stroke-neel" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d={BROWS[expression]} strokeWidth="4" />
      {wide && <path d="M-22-1a8 8 0 1 0 16 0a8 8 0 1 0-16 0M6-1a8 8 0 1 0 16 0a8 8 0 1 0-16 0" fill="white" strokeWidth="2" />}
      <g className="fill-neel" stroke="none">
        <circle cx="-14" cy="-1" r={wide ? 3 : 3.6} />
        <circle cx="14" cy="-1" r={wide ? 3 : 3.6} />
      </g>
      <path d="M0 0q7 9-2 10" />
      {talking !== true && <path d={MOUTHS[expression]} className={MOUTH_FILL[expression]} />}
      {talking && (
        <ellipse
          cx="0"
          cy="23"
          rx="9"
          ry="7"
          className={`origin-[0_23px] fill-sindoor ${talking === "aloud" ? "mouth-aloud" : "animate-talk"}`}
        />
      )}
      {expression === "hurried" && <path d="M37-22q-7 10 0 13q7-3 0-13z" className="fill-malai" />}
    </g>
  );
}
