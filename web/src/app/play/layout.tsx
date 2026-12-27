import type { ReactNode } from "react";
import { Street } from "@/components/street/Street";

/** Stays in place from one level to the next, so that the road can slide between them. */
export default function PlayLayout({ children }: { children: ReactNode }) {
  return <Street>{children}</Street>;
}
