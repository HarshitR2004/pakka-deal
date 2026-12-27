import type { Metadata } from "next";
import { getLevel, LEVELS } from "@/content/levels";
import { en } from "@/content/text/en";

export const dynamicParams = false;

export const generateStaticParams = () => LEVELS.map(({ id }) => ({ level: String(id) }));

export async function generateMetadata({ params }: PageProps<"/play/[level]">): Promise<Metadata> {
  const level = getLevel(Number((await params).level));
  return { title: level && en.sellers[level.seller].title };
}

/** The layout draws the street and reads the level from the address. */
export default function PlayPage() {
  return null;
}
