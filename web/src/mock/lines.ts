import type { LevelId } from "@/content/levels";
import type { Mood } from "@/lib/protocol";

export type LineId =
  | "greeting"
  | "discount"
  | "callback"
  | "last_price"
  | "go_back"
  | "insult"
  | "unclear"
  | "no_deal"
  | "deal"
  | "nudge";

type Lines = Partial<Record<LineId, string>>;

const FLAT: Lines = {
  discount: "चलिए, {PRICE} महीना दे दीजिए।",
  callback: "अरे, सुनिए! सुनिए तो! {PRICE} महीने में ले लीजिए।",
  last_price: "{PRICE} महीना, last price।",
  deal: "पक्का! {PRICE} महीना। चाबी ले लीजिए।",
};

const OFFER: Lines = {
  discount: "ठीक है, हम {PRICE} तक जा सकते हैं।",
  callback: "अरे, रुकिए! {PRICE} में बात बन सकती है।",
  last_price: "{PRICE} हमारा last offer है।",
  go_back: "जी, {PRICE} का offer है।",
  insult: "इतना तो हमारे manager को भी नहीं मिलता! ठीक से बताइए।",
  unclear: "जी? आप कितना सोच रहे हैं?",
  no_deal: "फिर तो बात नहीं बन पाएगी।",
  deal: "बधाई हो! {PRICE} साल का, पक्का।",
};

/** What each seller says in their own words. The moods listed here are the ones they can be in. */
const SELLERS: Partial<Record<LevelId, Partial<Record<Mood, Lines & { greeting: string }>>>> = {
  1: {
    cheerful: { greeting: "आइए, आइए! टमाटर देखिए, एकदम लाल! {PRICE} रुपये किलो।" },
    hurried: { greeting: "हाँ जी, टमाटर {PRICE} रुपये किलो। जल्दी बोलिए।" },
  },
  2: {
    cheerful: { greeting: "अरे आइए! ये जैकेट तो आप पर ख़ूब जमेगी। बस {PRICE} रुपये।" },
    hurried: { greeting: "जैकेट {PRICE} की है। जल्दी बताइए, और ग्राहक खड़े हैं।" },
    grumpy: { greeting: "{PRICE} रुपये। सुबह से सब बस दाम ही पूछ रहे हैं।" },
  },
  3: {
    hurried: {
      greeting: "स्टेशन? {PRICE} रुपये। जल्दी बैठिए।",
      discount: "ठीक है, {PRICE}। बैठिए।",
      callback: "अरे, सुनिए! सुनिए तो! {PRICE} में चलिए।",
      last_price: "{PRICE}, last price। चलना है तो बैठिए।",
      no_deal: "नहीं होगा। दूसरा ऑटो देख लीजिए।",
      deal: "पक्का। {PRICE}। बैठिए!",
    },
    grumpy: {
      greeting: "स्टेशन के {PRICE} लगेंगे। उधर से ख़ाली लौटना पड़ता है।",
      discount: "गैस का दाम पता है? {PRICE}, बस।",
      callback: "अरे, सुनिए! सुनिए तो! {PRICE} में चलिए।",
      go_back: "फिर आ गए? {PRICE} ही लगेगा। बैठिए।",
      insult: "इतने में तो गैस भी नहीं आती। ठीक किराया बोलिए।",
      no_deal: "जाइए, बस से चले जाइए।",
      deal: "ठीक है, {PRICE}। बैठिए।",
    },
  },
  4: {
    cheerful: { greeting: "आइए, आइए! फ़ोन एकदम नए जैसा है। बस {PRICE} रुपये।" },
    grumpy: { greeting: "ये फ़ोन {PRICE} का है। चलता है, और क्या चाहिए।" },
  },
  5: {
    cheerful: { ...FLAT, greeting: "आइए, बैठिए! मकान अपना ही समझिए। {PRICE} रुपये महीना।" },
    hurried: { ...FLAT, greeting: "किराया {PRICE} महीना। जल्दी बताइए, दूसरे लोग भी देखने आ रहे हैं।" },
    grumpy: { ...FLAT, greeting: "{PRICE} रुपये महीना। पिछले किरायेदार ने दीवारें ख़राब कर दीं।" },
  },
  6: {
    cheerful: { ...OFFER, greeting: "आपसे मिलकर बहुत अच्छा लगा! हमारा offer {PRICE} रुपये साल का है।" },
    hurried: { ...OFFER, greeting: "Offer {PRICE} साल का है। मेरी अगली meeting है, जल्दी बताइए।" },
    grumpy: { ...OFFER, greeting: "Budget वैसे ही कम है। {PRICE} साल का, बस।" },
  },
};

/** What any seller in this mood says when they have no words of their own. */
const SHARED: Lines = {
  callback: "अरे, सुनिए! सुनिए तो! {PRICE} में ले जाइए।",
  deal: "पक्का! {PRICE} में आपका।",
  nudge: "बोलिए?",
};

const MOODS: Record<Mood, Lines> = {
  cheerful: {
    discount: "अरे, आप भी ना! चलिए, {PRICE} दे दीजिए।",
    last_price: "बस जी, {PRICE} last price। इससे कम में मैं घर क्या ले जाऊँगा!",
    go_back: "हाँ हाँ, बताइए! {PRICE} में ले जाइए।",
    insult: "इतने में तो हमें भी नहीं मिलता! ठीक दाम बोलिए।",
    unclear: "क्या बोले आप? कितने में लेंगे?",
    no_deal: "रहने दीजिए जी, इतने में नहीं हो पाएगा।",
  },
  hurried: {
    discount: "ठीक है, {PRICE}। पैक करूँ?",
    last_price: "{PRICE}, last price। लेना है तो लीजिए।",
    go_back: "हाँ, {PRICE}। जल्दी।",
    insult: "मज़ाक का टाइम नहीं है। सही दाम बोलिए।",
    unclear: "कितना? साफ़ बोलिए।",
    no_deal: "नहीं होगा। अगला!",
  },
  grumpy: {
    discount: "दुकान का किराया भी देना होता है। {PRICE}, बस।",
    last_price: "कह दिया ना, {PRICE}। एक रुपया कम नहीं।",
    go_back: "फिर आ गए? {PRICE} ही लगेगा।",
    insult: "इतने में धागा भी नहीं आता। ठीक दाम बोलिए।",
    unclear: "क्या? दाम बोलिए, दाम।",
    no_deal: "जाइए, कहीं और देख लीजिए।",
  },
};

/** The player's ask again in firm, polite words. */
export const firmWords = (level: LevelId, amount: number | null) => {
  if (level === 6) return amount === null ? "मुझे इससे ज़्यादा चाहिए।" : `मुझे ${amount} चाहिए।`;
  const verb = level === 3 ? "चलिए" : "दे दीजिए";
  return amount === null ? "भैया, थोड़ा कम कर दीजिए।" : `भैया, ${amount} में ${verb}।`;
};

export const moodsOf = (level: LevelId) => Object.keys(SELLERS[level] ?? {}) as Mood[];

export const linesFor = (level: LevelId, mood: Mood) =>
  ({ ...SHARED, ...MOODS[mood], ...SELLERS[level]?.[mood] }) as Record<LineId, string>;
