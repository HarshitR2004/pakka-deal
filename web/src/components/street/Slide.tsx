import type { AnimationEvent, CSSProperties, ReactNode } from "react";

interface SlideProps {
  /** The level this belongs to, the one the player stands at, and the one they came from. */
  id: number;
  at: number;
  from: number;
  /** How much closer to the player it sits while they are at another level, in scene units. */
  pull?: number;
  onArrive?: () => void;
  className?: string;
  children: ReactNode;
}

const place = (id: number, standing: number, pull: number) => {
  const away = id - standing;
  return `translateX(calc(${away} * var(--step) - ${Math.sign(away) * pull} * var(--u)))`;
};

/** Something on the road. It slides from where it was at the last level to where it is at this one. */
export function Slide({ id, at, from, pull = 0, onArrive, className = "", children }: SlideProps) {
  // Which side of the player it is on, or comes from.
  const side = Math.sign(id - (id === at ? from : at)) || 1;
  const path = { "--from": place(id, from, pull), "--to": place(id, at, pull), "--side": side } as CSSProperties;
  const onAnimationEnd = ({ target, currentTarget }: AnimationEvent) => target === currentTarget && onArrive?.();
  return (
    <div style={path} onAnimationEnd={onAnimationEnd} className={`animate-slide absolute ${className}`}>
      {children}
    </div>
  );
}
