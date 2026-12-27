import { useText } from "@/hooks/useText";
import { fill } from "@/lib/format";

/** Drawn in a 24 x 24 space. */
export const STAR = "M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z";

interface StarsProps {
  won: number;
  className?: string;
  /** Bring the won stars in one after another. */
  animate?: boolean;
}

export function Stars({ won, className = "h-7", animate = false }: StarsProps) {
  const { starsWon } = useText();
  return (
    <span role="img" aria-label={fill(starsWon, { WON: won })} className={`inline-flex gap-1 ${className}`}>
      {[1, 2, 3].map((star) => {
        const lit = star <= won;
        return (
          <svg
            key={star}
            viewBox="0 0 24 24"
            className={`h-full ${lit && animate ? "animate-pop" : ""}`}
            style={{ animationDelay: `${star * 180}ms` }}
          >
            <path
              d={STAR}
              className={lit ? "fill-haldi stroke-sindoor" : "fill-transparent stroke-current opacity-50"}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
    </span>
  );
}
