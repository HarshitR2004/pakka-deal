import { htmlLang } from "@/content/languages";
import { useLanguage } from "@/hooks/useLanguage";

/** Words in the language of the round, marked so that screen readers and fonts treat them right. */
export function Spoken({ children }: { children: string }) {
  const [{ code }] = useLanguage();
  return <span lang={htmlLang(code)}>{children}</span>;
}
