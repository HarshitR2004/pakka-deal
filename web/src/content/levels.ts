export type LevelId = 1 | 2 | 3;
export type SellerId = "sabzi" | "jacket" | "hr";

export interface Level {
  id: LevelId;
  seller: SellerId;
  title: string;
  /** Hand-painted shop name above the awning. */
  sign: string;
  teaches: string;
  story: string;
  item: string;
  firstPrice: number;
  /** Best result needed in an earlier level before this one opens. */
  opensWith?: { level: LevelId; stars: number; label: string };
  comingSoon?: boolean;
}

export const LEVELS: Level[] = [
  {
    id: 1,
    seller: "sabzi",
    title: "Sabzi seller",
    sign: "ताज़ी सब्ज़ी",
    teaches: "Make an offer, then walk away",
    story: "Guests are coming for dinner and the dal still needs its tomatoes.",
    item: "Tomatoes, 1 kg",
    firstPrice: 80,
  },
  {
    id: 2,
    seller: "jacket",
    title: "Jacket seller",
    sign: "फ़ैशन जैकेट",
    teaches: "Hear the mood, then pick your tactic",
    story: "Your Manali bus leaves tonight and you own nothing warmer than a hoodie.",
    item: "Winter jacket",
    firstPrice: 1200,
    opensWith: { level: 1, stars: 1, label: "Win any discount from the sabzi seller" },
  },
  {
    id: 3,
    seller: "hr",
    title: "HR manager",
    sign: "एच आर ऑफ़िस",
    teaches: "Use the same skills on a salary offer",
    story: "They want you. Now they have named a number.",
    item: "Salary offer",
    firstPrice: 600000,
    opensWith: { level: 2, stars: 2, label: "Win 2 stars from the jacket seller" },
    comingSoon: true,
  },
];

export const getLevel = (id: number) => LEVELS.find((level) => level.id === id);
