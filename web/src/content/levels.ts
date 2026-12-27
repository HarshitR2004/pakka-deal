export type LevelId = 1 | 2 | 3 | 4 | 5 | 6;
export type SellerId = "sabzi" | "jacket" | "auto" | "mobile" | "landlord" | "hr";

/** The words for a level are in content/text, under its seller. */
export interface Level {
  id: LevelId;
  seller: SellerId;
  firstPrice: number;
  /** Follows the price on the counter, for prices that repeat. */
  per?: "month" | "year";
  /** The player bargains the number up, not down. */
  goesUp?: boolean;
  /** Prices are shown and spoken in steps of this many rupees. */
  priceStep: number;
}

export const LEVELS: Level[] = [
  {
    id: 1,
    seller: "sabzi",
    firstPrice: 80,
    priceStep: 1,
  },
  {
    id: 2,
    seller: "jacket",
    firstPrice: 1200,
    priceStep: 10,
  },
  {
    id: 3,
    seller: "auto",
    firstPrice: 300,
    priceStep: 5,
  },
  {
    id: 4,
    seller: "mobile",
    firstPrice: 12000,
    priceStep: 100,
  },
  {
    id: 5,
    seller: "landlord",
    firstPrice: 18000,
    per: "month",
    priceStep: 100,
  },
  {
    id: 6,
    seller: "hr",
    firstPrice: 600000,
    per: "year",
    goesUp: true,
    priceStep: 5000,
  },
];

export const levelPath = ({ id }: Level) => `/play/${id}/`;

export const getLevel = (id: number) => LEVELS.find((level) => level.id === id);
