import type { ReactNode } from "react";
import type { SellerId } from "@/content/levels";
import { Face, type Expression } from "./Face";

interface Costume {
  skin: string;
  /** Behind the head: long hair, hoods. */
  back?: ReactNode;
  body: ReactNode;
  /** Over the face: hair, moustache, glasses. */
  front: ReactNode;
}

const TORSO = "M-78 132q0-66 46-76l20-6h24l20 6q46 10 46 76z";

/** Sellers that aren't open yet have none. */
const COSTUMES: Partial<Record<SellerId, Costume>> = {
  sabzi: {
    skin: "#b5713f",
    body: (
      <>
        <path d={TORSO} className="fill-malai" />
        <path d="M0 60v72" />
        <path d="M-34 54q34 28 68 0l12 10q-8 22-26 28l4 40h-22l-4-38q-34-6-46-28z" className="fill-sindoor" />
        <path d="M4 110h20M5 118h20M-36 66q16 14 34 16M38 66q-12 12-24 15" className="stroke-malai" strokeWidth="2" />
      </>
    ),
    front: (
      <>
        <path d="M-37-4q-8-42 37-44q45 2 37 44q-4-18-14-24q-28 6-48-2q-10 10-12 26z" className="fill-neel" />
        <path d="M0 13q-9-3-20 5q10 3 20-1q10 4 20 1q-11-8-20-5z" className="fill-neel" />
      </>
    ),
  },
  jacket: {
    skin: "#c98a55",
    body: (
      <>
        <path d={TORSO} className="fill-mor" />
        <path d="M-73 100h146M-66 78h40M26 78h40" strokeWidth="2.5" />
        <path d="M-18 52l18 20 18-20 6 80h-48z" className="fill-haldi" />
        <path d="M-32 54l14-8 18 26-14 14zM32 54l-14-8-18 26 14 14z" className="fill-mor" />
      </>
    ),
    front: (
      <>
        <path
          d="M-36-2v14q2 32 36 34q34-2 36-34V-2q-6 14-12 16q-8-4-24-4t-24 4q-6-2-12-16zM-14 16q14-5 28 0v12q-14 6-28 0z"
          className="fill-neel"
          fillRule="evenodd"
        />
        <path d="M-39-14q-2-38 39-39t39 39z" className="fill-rani" />
        <rect x="-42" y="-24" width="84" height="13" rx="6" className="fill-haldi" />
      </>
    ),
  },
  auto: {
    skin: "#a5653a",
    body: (
      <>
        <path d={TORSO} fill="#b8924e" />
        <path d="M0 62v70M22 92h28v26H22zM42 92v-12" />
        <path d="M-32 54q-6 44-16 66l20 6q12-34 14-64zM32 54q6 26 6 34l-20 2-4-28z" className="fill-malai" />
        <path d="M-37 74l22 6M-41 92l22 6M-46 110l22 6M20 76l16-3" className="stroke-sindoor" />
        <path d="M-34 52q34 26 68 0l4 12q-38 26-76 0z" className="fill-malai" />
        <path d="M-20 60l-2 12M-6 65v12M8 65l1 12M22 59l4 11" className="stroke-sindoor" />
      </>
    ),
    front: (
      <>
        <path d="M-38 0q-10-50 34-48q20-10 36 8q10 12 6 40q-6-10-9-22q-26 2-46-8q-14 8-21 30z" className="fill-neel" />
        <path d="M0 10q-11-3-19 2q-6 4-12-1q1 10 13 9q12 0 18-5q6 5 18 5q12 1 13-9q-6 5-12 1q-8-5-19-2z" className="fill-neel" />
      </>
    ),
  },
  hr: {
    skin: "#a8683b",
    back: <path d="M-42 6q-8-58 42-58t42 58l4 44h-92z" className="fill-neel" />,
    body: (
      <>
        <path d={TORSO} className="fill-rani" />
        <path d="M-18 50l18 34 18-34z" className="fill-malai" />
        <path d="M-32 54l14-8 18 38v48M32 54l-14-8L0 84" />
        <path d="M-24 52l20 54M24 52l-12 54" className="stroke-haldi" />
        <rect x="-10" y="102" width="28" height="22" rx="3" className="fill-malai" />
      </>
    ),
    front: (
      <>
        <path d="M-37 0q-6-44 37-46q43 2 37 46q-8-26-30-32q-24 22-44 32z" className="fill-neel" />
        <path d="M-25-9h20v14h-20zM5-9h20v14H5zM-5-3H5" />
      </>
    ),
  },
};

interface SellerFigureProps {
  seller: SellerId;
  expression?: Expression;
  talking?: boolean;
}

/** An SVG group centred on the seller's head. Place it inside an <svg> with a transform. */
export function SellerFigure({ seller, expression = "neutral", talking = false }: SellerFigureProps) {
  const costume = COSTUMES[seller];
  if (!costume) return null;
  const { skin, back, body, front } = costume;
  return (
    <g fill="none" className="stroke-neel" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      {back}
      <path d="M-13 34v22q13 12 26 0V34z" fill={skin} />
      {body}
      <circle cx="-37" cy="4" r="8" fill={skin} />
      <circle cx="37" cy="4" r="8" fill={skin} />
      <path d="M-36-10q0-34 36-34t36 34v18q-2 36-36 38q-34-2-36-38z" fill={skin} />
      {front}
      <Face expression={expression} talking={talking} />
    </g>
  );
}
