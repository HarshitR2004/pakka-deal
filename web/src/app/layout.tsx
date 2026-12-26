import type { Metadata, Viewport } from "next";
import {
  Anek_Bangla,
  Anek_Devanagari,
  Anek_Gujarati,
  Anek_Gurmukhi,
  Anek_Kannada,
  Anek_Malayalam,
  Anek_Odia,
  Anek_Tamil,
  Anek_Telugu,
  Yatra_One,
} from "next/font/google";
import { ScreenLanguage } from "@/components/ui/ScreenLanguage";
import "./globals.css";

const yatra = Yatra_One({ variable: "--font-yatra", weight: "400", subsets: ["latin", "devanagari"] });
const anek = Anek_Devanagari({ variable: "--font-anek", subsets: ["latin", "devanagari"] });

// The same typeface in the other scripts. Browsers fetch each one only when a page shows that script.
const bangla = Anek_Bangla({ variable: "--font-bangla", subsets: ["bengali"], preload: false, adjustFontFallback: false });
const gujarati = Anek_Gujarati({ variable: "--font-gujarati", subsets: ["gujarati"], preload: false, adjustFontFallback: false });
const gurmukhi = Anek_Gurmukhi({ variable: "--font-gurmukhi", subsets: ["gurmukhi"], preload: false, adjustFontFallback: false });
const kannada = Anek_Kannada({ variable: "--font-kannada", subsets: ["kannada"], preload: false, adjustFontFallback: false });
const malayalam = Anek_Malayalam({ variable: "--font-malayalam", subsets: ["malayalam"], preload: false, adjustFontFallback: false });
const odia = Anek_Odia({ variable: "--font-odia", subsets: ["oriya"], preload: false, adjustFontFallback: false });
const tamil = Anek_Tamil({ variable: "--font-tamil", subsets: ["tamil"], preload: false, adjustFontFallback: false });
const telugu = Anek_Telugu({ variable: "--font-telugu", subsets: ["telugu"], preload: false, adjustFontFallback: false });

const fonts = [yatra, anek, bangla, gujarati, gurmukhi, kannada, malayalam, odia, tamil, telugu].map(({ variable }) => variable).join(" ");

export const metadata: Metadata = {
  title: { default: "Pakka Deal", template: "%s | Pakka Deal" },
  description: "Practise bargaining out loud with Indian sellers, and learn which words win a better price.",
};

export const viewport: Viewport = { themeColor: "#ffc01e" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={fonts}>
      <body>
        <ScreenLanguage>{children}</ScreenLanguage>
      </body>
    </html>
  );
}
