import type { ReactNode } from "react";
import type { PlayerId } from "@/content/players";
import { Face, type Expression } from "./Face";
import { Limb } from "./Limb";
import { OfficeChair } from "./OfficeChair";

interface Look {
  skin: string;
  sleeve: string;
  /** Behind everything: long hair, a backpack. */
  back?: ReactNode;
  /** Trousers in this colour, or a sari down to the ankles. */
  legs: string;
  sari?: boolean;
  /** Over the torso. */
  body: ReactNode;
  torso: string;
  /** Over the face: hair, headgear, glasses. */
  front: ReactNode;
  /** The arm away from the seller, when it holds something, and the thing it holds. */
  hold?: { arm: string; hand: [number, number]; behind?: ReactNode; inFront?: ReactNode };
}

const TORSO = "M-46 138q-4-62 12-74q6-6 20-10h28q14 4 20 10q16 12 12 74z";
const RED = "var(--color-sindoor)";
const YELLOW = "var(--color-haldi)";
const PINK = "var(--color-rani)";
const TEAL = "var(--color-mor)";
const GREEN = "var(--color-mehndi)";
const CREAM = "var(--color-malai)";
const DENIM = "#4a7fc4";

const LOOKS: Record<PlayerId, Look> = {
  ananya: {
    skin: "#c98f62",
    sleeve: DENIM,
    torso: PINK,
    legs: "#33458f",
    back: (
      <>
        <rect x="-58" y="58" width="116" height="82" rx="24" fill={GREEN} />
        <path d="M-40 4q-8-52 40-52t40 52v26h-80z" className="fill-neel" />
      </>
    ),
    body: (
      <>
        <path d="M-14 54q-24 4-30 26l-2 58h26q6-50-2-86zM14 54q24 4 30 26l2 58H20q-6-50 2-86z" fill={DENIM} />
        <path d="M-40 96h16M24 96h16" strokeWidth="2.5" />
        <path d="M-12 56q12 14 24 0" className="stroke-haldi" />
      </>
    ),
    front: (
      <>
        <path d="M-38 2q-6-44 38-46q44 2 38 46q-6-24-34-36q-10 22-42 36z" className="fill-neel" />
        {[44, 58, 72, 86].map((y, i) => (
          <ellipse key={y} cx={35 - i} cy={y} rx={10 - i} ry="9" className="fill-neel stroke-malai" strokeWidth="1.5" />
        ))}
        <path d="M34 38q8-10 2-22" className="stroke-neel" strokeWidth="10" />
        <path d="M27 95h10l3 14H24z" fill={RED} />
        <circle cx="-37" cy="15" r="3.5" className="fill-haldi" strokeWidth="1.5" />
      </>
    ),
  },
  harpreet: {
    skin: "#bd8150",
    sleeve: "#2f86d8",
    torso: "#2f86d8",
    legs: "#24539c",
    body: (
      <>
        <path d="M-46 112q46 12 92 0M-46 122q46 12 92 0" stroke={RED} strokeWidth="5" />
        <path d="M-15 54l15 16 15-16" fill={CREAM} />
        <text y="106" textAnchor="middle" stroke="none" fontSize="30" className="fill-malai font-sign">
          11
        </text>
      </>
    ),
    front: (
      <>
        <path
          d="M-36-2q-2 48 36 50q38-2 36-50q-6 16-14 18q-10-6-22-4q-12-2-22 4q-8-2-14-18zM-11 21q11-4 22 0v8q-11 5-22 0z"
          className="fill-neel"
          fillRule="evenodd"
        />
        <path d="M-41-10q-8-46 41-48q49 2 41 48q-14-14-41-17q-27 3-41 17z" fill={RED} />
        <path d="M-36-30q34-8 48-25M-41-16q46-10 66-34M38-22q-14-12-30-14M0-27l-6-10" strokeWidth="2.5" />
      </>
    ),
    hold: {
      arm: "M42 76q26 22 12 34",
      hand: [50, 108],
      behind: (
        <g transform="translate(52 106) rotate(24)">
          <rect x="-5" y="-54" width="10" height="66" rx="4" fill={RED} />
          <path d="M-11-54q0-10 11-12q11 2 11 12v-68q0-8-8-8h-6q-8 0-8 8z" fill="#e3b469" />
          <path d="M0-66v-60" strokeWidth="2" />
        </g>
      ),
    },
  },
  zoya: {
    skin: "#d9a273",
    sleeve: TEAL,
    torso: CREAM,
    legs: "#4b3f86",
    body: (
      <>
        <path d="M-14 54q-24 4-30 26l-2 58h32q10-38 6-80zM14 54q24 4 30 26l2 58H14Q4 100 8 58z" fill={TEAL} />
        <path d="M-10 62l-16 22 14 16M10 62l16 22-14 16" />
        <path d="M-40 72l78 66" strokeWidth="8" />
        <path d="M-40 72l78 66" stroke="#c98a3a" strokeWidth="4" />
      </>
    ),
    front: (
      <>
        <path
          d="M0-52q46 0 45 52q0 34-15 58q-30 22-60 0q-15-24-15-58q-1-52 45-52zM0-31q-30 0-29 28q2 36 29 38q27-2 29-38q1-28-29-28z"
          fill={PINK}
          fillRule="evenodd"
        />
        <path d="M-34 32q26 26 58 20M30-32q12 20 8 46" strokeWidth="2.5" />
      </>
    ),
    hold: {
      arm: "M42 74q15 24 12 48",
      hand: [54, 124],
      behind: (
        <>
          <rect x="26" y="128" width="66" height="50" rx="7" fill="#c98a3a" />
          <path d="M26 146h66M54 146v10h10v-10" strokeWidth="2.5" />
        </>
      ),
    },
  },
  sunita: {
    skin: "#b97b4a",
    sleeve: PINK,
    torso: PINK,
    legs: GREEN,
    sari: true,
    back: (
      <>
        <circle cx="30" cy="-34" r="19" className="fill-neel" />
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={20 + i * 7} cy={-50 + i * i * 2.4} r="6" className="fill-malai" strokeWidth="2" />
        ))}
      </>
    ),
    body: (
      <>
        <path d="M-46 138q-3-40 4-58q34 26 60-26q16 4 24 14q8 26 6 70z" fill={GREEN} />
        <path d="M-42 82q34 24 60-28" stroke={YELLOW} strokeWidth="7" />
        <path d="M24 78q-4 30-30 60" strokeWidth="2.5" />
        <path d="M-12 58q12 16 24 0" className="stroke-haldi" strokeWidth="4" />
      </>
    ),
    front: (
      <>
        <path d="M-37 2q-6-46 37-46q43 0 37 46q-6-26-37-37q-31 11-37 37z" className="fill-neel" />
        <path d="M0-43v10" stroke={RED} strokeWidth="4" />
        <circle cy="-17" r="4.5" fill={RED} strokeWidth="1.5" />
        <circle cx="-38" cy="16" r="5" className="fill-haldi" strokeWidth="2" />
        <circle cx="38" cy="16" r="5" className="fill-haldi" strokeWidth="2" />
      </>
    ),
    hold: {
      arm: "M42 74q17 24 16 50",
      hand: [58, 126],
      behind: (
        <g transform="translate(62 128)">
          <path d="M-18 16q0-22 18-22t18 22" strokeWidth="5" />
          <path d="M-34 14h68l6 76h-80z" fill={CREAM} />
          <path d="M-36 34h72M-38 66h76" stroke={RED} strokeWidth="8" />
          <path d="M-14 14l-2 76M14 14l2 76" stroke="#2f86d8" strokeWidth="7" />
          <path d="M-34 14h68l6 76h-80z" />
          <path d="M-26 14q-10-22 2-34q12 14 6 34M-10 14q2-30 14-30t8 30" fill={GREEN} />
        </g>
      ),
    },
  },
  mohan: {
    skin: "#c08a5c",
    sleeve: CREAM,
    torso: TEAL,
    legs: "#9a7548",
    body: (
      <>
        <path d="M-16 54l16 28 16-28z" fill={CREAM} />
        <path d="M0 92l10 12-10 12-10-12zM-26 92l10 12-10 12-10-12zM26 92l10 12-10 12-10-12z" className="fill-haldi" strokeWidth="2" />
        <path d="M-44 130h88" strokeWidth="2.5" />
      </>
    ),
    front: (
      <>
        <path
          d="M0-50q45 0 43 50q0 30-14 46h-58q-14-16-14-46q-2-50 43-50zM0-26q-28 0-28 24q0 36 28 37q28-1 28-37q0-24-28-24z"
          fill="#8a4b2a"
          fillRule="evenodd"
        />
        <path d="M-41-18q41-20 82 0" stroke={YELLOW} strokeWidth="5" />
        <circle cy="-54" r="9" fill={RED} />
        <path d="M0 12q-9-4-19 4q9 5 19 1q10 4 19-1q-10-8-19-4z" className="fill-malai" strokeWidth="2.5" />
        <path d="M-36 44q36 18 72 0l4 14q-14 8-24 10l2 40H-2l-2-36q-22 0-36-14z" fill={RED} />
        <path d="M-20 52l-3 13M0 55v14M20 52l3 12M-2 84h20M-2 96h20" className="stroke-malai" strokeWidth="3" />
      </>
    ),
  },
  lalita: {
    skin: "#c89468",
    sleeve: "#8f4fa8",
    torso: CREAM,
    legs: CREAM,
    sari: true,
    back: <circle cx="-2" cy="-46" r="16" fill="white" />,
    body: (
      <>
        <path d="M-15 54q-32 6-36 40q0 26 6 44h28q-6-22 8-36L30 58l-12-4L0 74z" fill="#8f4fa8" />
        <path d="M15 54q32 6 36 40q0 26-6 44H26q2-36-26-64z" fill="#8f4fa8" />
        <path d="M-17 138q-6-22 8-36L0 88q24 22 26 50" className="stroke-haldi" strokeWidth="4" />
        <path d="M-38 92l6 6 6-6M-40 112l6 6 6-6M30 96l6 6 6-6M34 116l5 5 5-5" className="stroke-haldi" strokeWidth="2.5" />
      </>
    ),
    front: (
      <>
        <path d="M-37 0q-6-44 37-44q43 0 37 44q-8-24-37-33q-29 9-37 33z" fill="white" />
        <circle cx="-14" cy="-1" r="11.5" fill="white" fillOpacity="0.35" />
        <circle cx="14" cy="-1" r="11.5" fill="white" fillOpacity="0.35" />
        <path d="M-3-2h6M-26-3l-9-3M26-3l9-3" />
        <path d="M-28 13q3 3 2 7M28 13q-3 3-2 7" strokeWidth="2" />
      </>
    ),
    hold: {
      arm: "M42 78q24 16 20 40",
      hand: [62, 120],
      behind: (
        <>
          <path d="M62 232V112q0-14 13-14t13 12" strokeWidth="12" />
          <path d="M62 232V112q0-14 13-14t13 12" stroke="#a5653a" strokeWidth="6" />
        </>
      ),
    },
  },
};

export type Pose = "rest" | "talk" | "cheer" | "shock";

/** The arm on the seller's side, which moves. */
const ARMS: Record<Pose, { arm: string; hand: [number, number] }> = {
  rest: { arm: "M-42 74q-15 24-12 48", hand: [-54, 124] },
  talk: { arm: "M-42 74q-14 22-16 30q-12-4-24-18", hand: [-83, 84] },
  cheer: { arm: "M-42 74q-28-10-26-60", hand: [-68, 10] },
  shock: { arm: "M-42 78q-32 12-14-30", hand: [-46, 32] },
};

const OTHER_ARM = { arm: "M42 74q15 24 12 48", hand: [54, 124] as [number, number] };

const Hand = ({ at: [x, y], skin }: { at: [number, number]; skin: string }) => <circle cx={x} cy={y} r="11" fill={skin} />;

const Shoes = ({ y }: { y: number }) => (
  <path d={`M-34 ${y}q0-13 14-13t14 13zM6 ${y}q0-13 14-13t14 13z`} className="fill-rani" />
);

function Standing({ legs, sari }: Look) {
  if (!sari)
    return (
      <>
        <Limb d="M-20 138v84" fill={legs} width={25} />
        <Limb d="M20 138v84" fill={legs} width={25} />
        <Shoes y={236} />
      </>
    );
  return (
    <>
      <Shoes y={236} />
      <path d="M-46 134h92l8 90q-54 14-108 0z" fill={legs} />
      <path d="M-54 224q54 14 108 0l-1-12q-53 13-106 0z" className="fill-haldi" strokeWidth="2" />
      <path d="M-8 138q-6 44-2 76M6 138q2 44 12 74M-24 140q-6 40-6 72" strokeWidth="2" />
    </>
  );
}

function Sitting({ legs, sari }: Look) {
  if (!sari)
    return (
      <>
        <Limb d="M-22 142q-10 10-9 22v50" fill={legs} width={27} />
        <Limb d="M22 142q10 10 9 22v50" fill={legs} width={27} />
        <g transform="translate(0 -8)">
          <path d="M-47 236q0-14 16-14t16 14zM15 236q0-14 16-14t16 14z" className="fill-rani" />
        </g>
      </>
    );
  return (
    <>
      <Shoes y={230} />
      <path d="M-48 130h96q14 8 12 28l-6 58q-54 14-108 0l-6-58q-2-20 12-28z" fill={legs} />
      <path d="M-54 216q54 14 108 0l1-12q-55 13-110 0z" className="fill-haldi" strokeWidth="2" />
      <path d="M-40 158q40 14 80 0" strokeWidth="2" />
    </>
  );
}

interface PlayerFigureProps {
  player: PlayerId;
  expression?: Expression;
  pose?: Pose;
  talking?: boolean | "aloud";
  /** In an office chair instead of standing. */
  seated?: boolean;
}

/** An SVG group centred on the player's head, with the feet 236 below. Place it inside an <svg>. */
export function PlayerFigure({ player, expression = "neutral", pose = "rest", talking = false, seated }: PlayerFigureProps) {
  const look = LOOKS[player];
  const { skin, sleeve, hold } = look;
  const free = ARMS[pose];
  const other = hold ?? OTHER_ARM;

  return (
    <g fill="none" className="stroke-neel" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      {look.back}
      {seated && <OfficeChair />}
      {hold?.behind}
      {seated ? <Sitting {...look} /> : <Standing {...look} />}
      <path d="M-13 34v24q13 10 26 0V34z" fill={skin} />
      <Limb d={other.arm} fill={sleeve} />
      <Hand at={other.hand} skin={skin} />
      {pose !== "shock" && pose !== "cheer" && <Limb d={free.arm} fill={sleeve} />}
      <path d={TORSO} fill={look.torso} />
      {look.body}
      <circle cx="-37" cy="4" r="8" fill={skin} />
      <circle cx="37" cy="4" r="8" fill={skin} />
      <path d="M-36-10q0-34 36-34t36 34v18q-2 36-36 38q-34-2-36-38z" fill={skin} />
      <Face expression={expression} talking={talking} />
      {look.front}
      {(pose === "shock" || pose === "cheer") && <Limb d={free.arm} fill={sleeve} />}
      <Hand at={free.hand} skin={skin} />
    </g>
  );
}
