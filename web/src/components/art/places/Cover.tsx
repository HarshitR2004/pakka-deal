import type { ReactNode } from "react";
import type { SellerId } from "@/content/levels";
import { spots } from "../Goods";

/** What a shop's shutter, curtain or gate is doing. */
export type Door = "closed" | "opening" | "closing";

const UP: Record<Door, string> = { closed: "", opening: "animate-roll-up", closing: "animate-roll-down" };
const APART: Record<Door, string> = { closed: "", opening: "animate-part", closing: "animate-meet" };

const Shutter = () => (
  <>
    <rect x="22" y="60" width="356" height="256" fill="#c9c3d6" />
    <path d={spots(15, 16, 76).map((y) => `M22 ${y}h356`).join("")} stroke="#8f88ab" strokeWidth="4" />
    <rect x="22" y="298" width="356" height="16" fill="#8f88ab" />
    <path d="M176 290h48" strokeWidth="8" />
  </>
);

const Tarpaulin = () => (
  <>
    <path d="M22 60h356v244q-22 16-44 2t-45 4q-22 12-44 0t-45 2q-22 12-44-2t-45 4q-22 10-45-6t-44-2z" fill="#2f86d8" />
    <path d="M70 64q10 120-4 238M140 64q-10 120 6 240M214 64q12 120-2 240M288 64q-12 120 4 238M340 64q8 120-4 238" stroke="#1f63a8" strokeWidth="4" />
    <path d="M22 96h356" stroke="#8cc3f2" strokeWidth="5" strokeDasharray="4 14" />
  </>
);

const Gate = () => (
  <>
    <path d="M102 312V152q48 4 98-24v184z" fill="#3b4aa0" fillOpacity="0.25" />
    <path d="M102 312V152q48 4 98-24v184M102 196h98M102 280h98" strokeWidth="6" stroke="#2c3780" />
    <path d={spots(4, 20, 120).map((x) => `M${x} 148v164`).join("")} strokeWidth="5" stroke="#2c3780" />
    <circle cx="150" cy="238" r="17" className="fill-haldi" />
  </>
);

const Glass = () => (
  <>
    <rect x="18" y="60" width="182" height="256" fill="#a9dcec" fillOpacity="0.82" />
    <path d="M52 250l70-120M80 270l70-120" className="stroke-white" strokeWidth="9" />
    <path d="M184 176v56" strokeWidth="8" />
  </>
);

/** Two halves that open to the sides. The right one is the left one mirrored. */
const Halves = ({ door, edge, children }: { door: Door; edge: string; children: ReactNode }) =>
  ["", "translate(400 0) scale(-1 1)"].map((mirror) => (
    <g key={mirror} transform={mirror}>
      <g className={`${edge} ${APART[door]}`}>{children}</g>
    </g>
  ));

/** What closes a place while the player is elsewhere. The auto has none, because it drives up instead. */
export function Cover({ seller, door }: { seller: SellerId; door: Door }) {
  switch (seller) {
    case "auto":
      return null;
    case "landlord":
      return (
        <Halves door={door} edge="origin-[102px_0]">
          <Gate />
        </Halves>
      );
    case "hr":
      return (
        <Halves door={door} edge="origin-[18px_0]">
          <Glass />
        </Halves>
      );
    default:
      return <g className={`origin-[0_60px] ${UP[door]}`}>{seller === "sabzi" ? <Tarpaulin /> : <Shutter />}</g>;
  }
}
