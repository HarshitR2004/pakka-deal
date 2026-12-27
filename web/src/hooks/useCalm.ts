import { useEffect, useLayoutEffect, useRef } from "react";

const loops = (element: HTMLElement | null) =>
  (element?.getAnimations({ subtree: true }) ?? []).filter(
    ({ effect }) => effect?.getTiming().iterations === Infinity,
  );

/** Slows down everything that keeps moving inside the element, without a jump. */
export function useCalm(calm: boolean) {
  const ref = useRef<HTMLDivElement>(null);

  // Counted from when the page opened, so traffic carries on where it was when the road is drawn again.
  useLayoutEffect(() => loops(ref.current).forEach((loop) => (loop.startTime = 0)), []);

  useEffect(() => loops(ref.current).forEach((loop) => loop.updatePlaybackRate(calm ? 0.35 : 1)), [calm]);

  return ref;
}
