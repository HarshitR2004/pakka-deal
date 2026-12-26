import type { ReactNode } from "react";

/** One line of the bargaining, with the player on the right and the seller on the left. */
export function Bubble({ who, children }: { who: "you" | "seller"; children: ReactNode }) {
  const you = who === "you";
  return (
    <p
      className={`w-fit max-w-[85%] rounded-2xl px-4 pt-2.5 pb-2 ${
        you ? "ml-auto rounded-br-none bg-rani" : "rounded-bl-none bg-malai text-neel"
      }`}
    >
      <span className="block text-sm font-semibold">{you ? "You" : "Seller"}</span>
      {children}
    </p>
  );
}
