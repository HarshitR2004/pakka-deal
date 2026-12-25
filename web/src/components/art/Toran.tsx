import { useId } from "react";

const SWAG = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
  const x = i * 10;
  return { x, y: 8 + 22 * (1 - ((x - 60) / 60) ** 2) };
});

/** Marigold and mango-leaf garland that hangs over a doorway. */
export function Toran({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <svg aria-hidden className={`block h-14 w-full ${className}`}>
      <defs>
        <pattern id={id} width="120" height="56" patternUnits="userSpaceOnUse">
          {[0, 120].map((x) => (
            <g key={x} className="fill-mehndi">
              <path d={`M${x} 8c-9 12-8 26 0 40c8-14 9-28 0-40z`} />
              <path d={`M${x} 8c-16 6-21 16-21 30c12-6 19-16 21-30zM${x} 8c16 6 21 16 21 30c-12-6-19-16-21-30z`} />
            </g>
          ))}
          {[...SWAG, { x: 120, y: 8 }].map(({ x, y }, i) => (
            <circle key={x} cx={x} cy={y} r="7.5" className={i % 2 ? "fill-malai" : "fill-sindoor"} />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="56" fill={`url(#${id})`} />
      <rect width="100%" height="6" className="fill-rani" />
    </svg>
  );
}
