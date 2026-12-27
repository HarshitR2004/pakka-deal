"use client";

import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Game } from "@/components/round/Game";
import { getLevel } from "@/content/levels";

/** Shows the level in the address, and remembers the one before it, which the road slides away from. */
export function Street({ children }: { children: ReactNode }) {
  const id = Number(useParams<{ level: string }>().level);
  const [trip, setTrip] = useState({ from: id, to: id });
  if (trip.to !== id) setTrip({ from: trip.to, to: id });

  const level = getLevel(id);
  if (!level) return children;
  return <Game key={id} level={level} from={trip.from} />;
}
