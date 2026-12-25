import type { Mood } from "@/lib/protocol";

export type Expression = Mood | "neutral";

const BROWS: Record<Expression, string> = {
  neutral: "M-22-12q8-5 16-1M6-13q8-4 16 1",
  cheerful: "M-22-15q8-8 16-2M6-17q8-6 16 2",
  hurried: "M-22-13l16-6M6-19l16 6",
  grumpy: "M-22-17l17 8M5-9l17-8",
};

const MOUTHS: Record<Expression, string> = {
  neutral: "M-9 22h18",
  cheerful: "M-13 18q13 17 26 0z",
  hurried: "M-7 19q7-5 14 0q-1 9-7 9t-7-9z",
  grumpy: "M-11 25q11-9 22 0",
};

/** Drawn around the middle of the head. During a round the face stays neutral, so it never gives the mood away. */
export function Face({ expression, talking }: { expression: Expression; talking: boolean }) {
  return (
    <g fill="none" className="stroke-neel" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d={BROWS[expression]} strokeWidth="4" />
      <g className="fill-neel" stroke="none">
        <circle cx="-14" cy="-1" r="3.6" />
        <circle cx="14" cy="-1" r="3.6" />
      </g>
      <path d="M0 0q7 9-2 10" />
      {talking ? (
        <ellipse cx="0" cy="23" rx="9" ry="6" className="origin-[0_23px] animate-talk fill-sindoor" />
      ) : (
        <path d={MOUTHS[expression]} className={expression === "cheerful" ? "fill-malai" : ""} />
      )}
      {expression === "hurried" && <path d="M37-22q-7 10 0 13q7-3 0-13z" className="fill-malai" />}
    </g>
  );
}
