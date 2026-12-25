import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Yatra_One } from "next/font/google";
import "./globals.css";

const yatra = Yatra_One({ variable: "--font-yatra", weight: "400", subsets: ["latin", "devanagari"] });
const anek = Anek_Devanagari({ variable: "--font-anek", subsets: ["latin", "devanagari"] });

export const metadata: Metadata = {
  title: { default: "Pakka Deal", template: "%s | Pakka Deal" },
  description: "Practise bargaining out loud with Indian sellers, and learn when staying quiet wins a better price.",
};

export const viewport: Viewport = { themeColor: "#ffc01e" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${yatra.variable} ${anek.variable}`}>
      <body>{children}</body>
    </html>
  );
}
