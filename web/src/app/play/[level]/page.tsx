import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Game } from "@/components/round/Game";
import { getLevel, LEVELS } from "@/content/levels";
import { en } from "@/content/text/en";

export const dynamicParams = false;

const playable = LEVELS.filter((level) => !level.comingSoon);

export const generateStaticParams = () => playable.map(({ id }) => ({ level: String(id) }));

export async function generateMetadata({ params }: PageProps<"/play/[level]">): Promise<Metadata> {
  const level = getLevel(Number((await params).level));
  return { title: level && en.sellers[level.seller].title };
}

export default async function PlayPage({ params }: PageProps<"/play/[level]">) {
  const { level: id } = await params;
  const level = getLevel(Number(id));
  if (!level) notFound();
  return <Game key={level.id} level={level} />;
}
