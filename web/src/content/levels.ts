export type LevelId = 1 | 2 | 3 | 4 | 5 | 6;
export type SellerId = "sabzi" | "jacket" | "auto" | "mobile" | "landlord" | "hr";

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
  /** Follows the price on the start page, for prices that repeat. */
  per?: string;
  /** Prices are shown and spoken in steps of this many rupees. */
  priceStep: number;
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
    teaches: "Name a price, then say “rehne do”",
    story: "Guests are coming for dinner and the dal still needs its tomatoes.",
    item: "Tomatoes, 1 kg",
    firstPrice: 80,
    priceStep: 1,
  },
  {
    id: 2,
    seller: "jacket",
    title: "Jacket seller",
    sign: "फ़ैशन जैकेट",
    teaches: "Hear the mood, then choose what to say",
    story: "Your Manali bus leaves tonight and you own nothing warmer than a hoodie.",
    item: "Winter jacket",
    firstPrice: 1200,
    priceStep: 10,
    opensWith: { level: 1, stars: 1, label: "Win any discount from the sabzi seller" },
  },
  {
    id: 3,
    seller: "auto",
    title: "Auto driver",
    sign: "ऑटो स्टैंड",
    teaches: "Say one clear thing, fast",
    story: "Your train leaves in forty minutes and the meter, of course, is broken.",
    item: "Ride to the station",
    firstPrice: 300,
    priceStep: 5,
    opensWith: { level: 2, stars: 2, label: "Win 2 stars from the jacket seller" },
  },
  {
    id: 4,
    seller: "mobile",
    title: "Mobile shop",
    sign: "मोबाइल घर",
    teaches: "Give specific reasons",
    story: "Your screen gave up this morning and a new phone is out of the question.",
    item: "Second-hand phone",
    firstPrice: 12000,
    priceStep: 100,
    opensWith: { level: 3, stars: 2, label: "Win 2 stars from the auto driver" },
    comingSoon: true,
  },
  {
    id: 5,
    seller: "landlord",
    title: "Landlord",
    sign: "किराये का मकान",
    teaches: "Stay calm when the number is big",
    story: "The flat is ten minutes from work and the balcony gets the morning sun.",
    item: "Monthly rent",
    firstPrice: 18000,
    per: "a month",
    priceStep: 100,
    opensWith: { level: 4, stars: 2, label: "Win 2 stars from the mobile shop" },
    comingSoon: true,
  },
  {
    id: 6,
    seller: "hr",
    title: "HR manager",
    sign: "एच आर ऑफ़िस",
    teaches: "Ask for more instead of less",
    story: "They want you. Now they have named a number.",
    item: "Salary offer",
    firstPrice: 600000,
    per: "a year",
    priceStep: 1000,
    opensWith: { level: 5, stars: 2, label: "Win 2 stars from the landlord" },
    comingSoon: true,
  },
];

export const getLevel = (id: number) => LEVELS.find((level) => level.id === id);
