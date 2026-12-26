export type LevelId = 1 | 2 | 3 | 4 | 5 | 6;
export type SellerId = "sabzi" | "jacket" | "auto" | "mobile" | "landlord" | "hr";

/** The words for a level are in content/text, under its seller. */
export interface Level {
  id: LevelId;
  seller: SellerId;
  firstPrice: number;
  /** Follows the price on the start page, for prices that repeat. */
  per?: "month" | "year";
  /** Prices are shown and spoken in steps of this many rupees. */
  priceStep: number;
  comingSoon?: boolean;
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
    comingSoon: true,
  },
  {
    id: 5,
    seller: "landlord",
    firstPrice: 18000,
    per: "month",
    priceStep: 100,
    comingSoon: true,
  },
  {
    id: 6,
    seller: "hr",
    firstPrice: 600000,
    per: "year",
    priceStep: 1000,
    comingSoon: true,
  },
];

export const getLevel = (id: number) => LEVELS.find((level) => level.id === id);
