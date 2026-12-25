import Link from "next/link";
import type { CSSProperties } from "react";

export function Wordmark() {
  return (
    <Link
      href="/"
      className="painted inline-block text-3xl text-rani"
      style={{ "--shade": "var(--color-malai)" } as CSSProperties}
    >
      Pakka Deal
    </Link>
  );
}
