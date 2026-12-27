import type { CSSProperties, ReactNode } from "react";

/**
 * The places are drawn 1040 wide and 560 high, with x = 0 behind the seller. The ground starts at y = 345 and the
 * stall stands on y = 430. The first and the last place run on to x = -800 and 800, where the road ends. Backgrounds are pale and have no outlines, so that the people in front stand out.
 */

/** Repeats a drawing all the way across a place. */
export const Row = ({ step, children }: { step: number; children: ReactNode }) =>
  Array.from({ length: Math.ceil(1600 / step) }, (_, i) => (
    <g key={i} transform={`translate(${-800 + i * step} 0)`}>
      {children}
    </g>
  ));

interface PassingProps {
  y: number;
  /** How long it takes from one side to the other, and how far along it is at first. */
  seconds: number;
  ahead?: number;
  /** Goes from right to left. Drawings face right, so they are mirrored. */
  back?: boolean;
  children: ReactNode;
}

/** Something that crosses the place again and again. */
export const Passing = ({ y, seconds, ahead = 0, back = false, children }: PassingProps) => (
  <g transform={`translate(0 ${y}) scale(${back ? -1 : 1} 1)`}>
    <g
      style={
        {
          "--from": "translateX(-680px)",
          "--to": "translateX(680px)",
          animation: `travel ${seconds}s linear ${-ahead}s infinite`,
        } as CSSProperties
      }
    >
      {children}
    </g>
  </g>
);

export const Wheels = ({ at, r = 11 }: { at: number[]; r?: number }) =>
  at.map((x) => (
    <g key={x} transform={`translate(${x} ${-r})`}>
      <circle r={r} fill="#4b4570" />
      <circle r={r * 0.45} fill="#d8d3e8" />
    </g>
  ));
