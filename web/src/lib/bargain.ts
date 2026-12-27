/** Share of the possible discount, in percent, that wins 2 and 3 stars. */
export const STAR_MARKS = [60, 80] as const;

/** Rounds up to the seller's price step. The small trim hides floating point noise. */
export const roundUp = (amount: number, step: number) => Math.ceil(Number((amount / step).toFixed(6))) * step;

/** How far the price was from 3 stars, in the seller's price steps. */
export function shortOfThreeStars(first: number, secret: number, final: number, step: number) {
  const threeStarPrice = first - ((first - secret) * STAR_MARKS[1]) / 100;
  return roundUp(Math.abs(final - threeStarPrice), step);
}
