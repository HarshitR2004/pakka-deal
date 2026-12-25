import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Game } from "@/components/round/Game";
import { getLevel, LEVELS } from "@/content/levels";

export const dynamicParams = false;

const playable = LEVELS.filter((level) => !level.comingSoon);

export const generateStaticParams = () => playable.map(({ id }) => ({ level: String(id) }));

export async function generateMetadata({ params }: PageProps<"/play/[level]">): Promise<Metadata> {
  const { level } = await params;
  return { title: getLevel(Number(level))?.title };
}

export default async function PlayPage({ params }: PageProps<"/play/[level]">) {
  const { level: id } = await params;
  const level = getLevel(Number(id));
  if (!level) notFound();
  return <Game key={level.id} level={level} />;
}
