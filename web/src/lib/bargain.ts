/** Share of the possible discount, in percent, that wins 2 and 3 stars. */
export const STAR_MARKS = [60, 80] as const;

/** Prices are shown and spoken rounded up to the seller's step. The small trim hides floating point noise. */
export const roundUp = (amount: number, step: number) => Math.ceil(Number((amount / step).toFixed(6))) * step;

/** How much less the player had to pay for 3 stars, in the seller's price steps. */
export function shortOfThreeStars(first: number, secret: number, final: number, step: number) {
  const threeStarPrice = first - ((first - secret) * STAR_MARKS[1]) / 100;
  return roundUp(final - threeStarPrice, step);
}
