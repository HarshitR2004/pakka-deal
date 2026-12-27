import type { Phase } from "@/lib/protocol";

const DOTS = [0, 1, 2];

/** Whose turn it is, at a glance: the mic glows with the player's voice, thinks with dots, and rests while the seller talks. */
export function BigMic({ phase }: { phase: Phase }) {
  const listening = phase === "waiting" || phase === "choice";
  const thinking = phase === "player_talking";
  return (
    <div aria-hidden className="relative mx-auto size-24">
      {listening && (
        <>
          <span className="mic-glow absolute inset-0 rounded-full bg-haldi/35" />
          <span className="absolute inset-0 animate-ring rounded-full border-4 border-haldi" />
        </>
      )}
      <span
        className={`relative flex size-full items-center justify-center rounded-full border-4 transition-colors duration-300 ${
          listening ? "border-malai bg-haldi text-neel" : thinking ? "border-malai bg-mor text-malai" : "border-malai/50 bg-transparent text-malai"
        }`}
      >
        {thinking ? (
          <span className="flex gap-2">
            {DOTS.map((i) => (
              <span key={i} className="size-4 animate-think rounded-full bg-malai" style={{ animationDelay: `${i * 160}ms` }} />
            ))}
          </span>
        ) : listening ? (
          <svg viewBox="0 0 48 48" className="w-3/5" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
            <rect x="17" y="5" width="14" height="24" rx="7" fill="currentColor" />
            <path d="M10 23q0 14 14 14t14-14M24 37v7M17 44h14" />
          </svg>
        ) : (
          <span className="flex h-12 items-center gap-1.5">
            {[0.5, 0.9, 0.65, 1, 0.55].map((height, i) => (
              <span
                key={i}
                className="w-2 animate-talk rounded-full bg-malai"
                style={{ height: `${height * 100}%`, animationDelay: `${i * -110}ms` }}
              />
            ))}
          </span>
        )}
      </span>
    </div>
  );
}
