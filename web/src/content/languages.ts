/** The languages a round can be played in, by the codes the voice server uses. */
export const LANGUAGES = [
  { code: "hi-IN", name: "Hindi", ownName: "हिन्दी" },
  { code: "en-IN", name: "English", ownName: "English" },
  { code: "bn-IN", name: "Bengali", ownName: "বাংলা" },
  { code: "gu-IN", name: "Gujarati", ownName: "ગુજરાતી" },
  { code: "kn-IN", name: "Kannada", ownName: "ಕನ್ನಡ" },
  { code: "ml-IN", name: "Malayalam", ownName: "മലയാളം" },
  { code: "mr-IN", name: "Marathi", ownName: "मराठी" },
  { code: "od-IN", name: "Odia", ownName: "ଓଡ଼ିଆ" },
  { code: "pa-IN", name: "Punjabi", ownName: "ਪੰਜਾਬੀ" },
  { code: "ta-IN", name: "Tamil", ownName: "தமிழ்" },
  { code: "te-IN", name: "Telugu", ownName: "తెలుగు" },
] as const;

export type Language = (typeof LANGUAGES)[number];
export type LanguageCode = Language["code"];

/** The code browsers know a language by. Only Odia differs. */
export const htmlLang = (code: LanguageCode) => (code === "od-IN" ? "or-IN" : code);
