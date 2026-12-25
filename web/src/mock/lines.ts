import type { Mood } from "@/lib/protocol";

type LineId = "discount" | "last_price" | "too_soon" | "insult" | "unclear" | "no_deal";

export const GREETINGS: Record<number, Record<Mood, string>> = {
  1: {
    cheerful: "आइए, आइए! टमाटर देखिए, एकदम लाल! {PRICE} रुपये किलो।",
    hurried: "हाँ जी, टमाटर {PRICE} रुपये किलो। जल्दी बोलिए।",
    grumpy: "टमाटर {PRICE} रुपये किलो। दबा के मत देखिए।",
  },
  2: {
    cheerful: "अरे आइए! ये जैकेट तो आप पर ख़ूब जमेगी। बस {PRICE} रुपये।",
    hurried: "जैकेट {PRICE} की है। जल्दी बताइए, और ग्राहक खड़े हैं।",
    grumpy: "{PRICE} रुपये। सुबह से सब बस दाम ही पूछ रहे हैं।",
  },
};

export const LINES: Record<Mood, Record<LineId, string>> = {
  cheerful: {
    discount: "अरे, आप भी ना! चलिए, {PRICE} दे दीजिए।",
    last_price: "बस जी, {PRICE} last price। इससे कम में मैं घर क्या ले जाऊँगा!",
    too_soon: "हाँ हाँ, बताइए! {PRICE} में ले जाइए।",
    insult: "इतने में तो हमें भी नहीं मिलता! ठीक दाम बोलिए।",
    unclear: "क्या बोले आप? कितने में लेंगे?",
    no_deal: "रहने दीजिए जी, इतने में नहीं हो पाएगा।",
  },
  hurried: {
    discount: "ठीक है, {PRICE}। पैक करूँ?",
    last_price: "{PRICE}, last price। लेना है तो लीजिए।",
    too_soon: "हाँ, {PRICE}। जल्दी।",
    insult: "मज़ाक का टाइम नहीं है। सही दाम बोलिए।",
    unclear: "कितना? साफ़ बोलिए।",
    no_deal: "नहीं होगा। अगला!",
  },
  grumpy: {
    discount: "दुकान का किराया भी देना होता है। {PRICE}, बस।",
    last_price: "कह दिया ना, {PRICE}। एक रुपया कम नहीं।",
    too_soon: "फिर आ गए? {PRICE} ही लगेगा।",
    insult: "इतने में धागा भी नहीं आता। ठीक दाम बोलिए।",
    unclear: "क्या? दाम बोलिए, दाम।",
    no_deal: "जाइए, कहीं और देख लीजिए।",
  },
};

export const CALLBACK = "अरे, सुनिए! सुनिए तो! {PRICE} में ले जाइए।";
export const NUDGE = "बोलिए?";
export const DEAL = "पक्का! {PRICE} में आपका।";
export const WALK_AWAY_LINE = "Rehne do, bhaiya.";
