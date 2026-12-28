import type { CSSProperties, ReactNode } from "react";
import { Limb } from "./Limb";

interface Onlooker {
  /** The head's place, and how far back they stand. */
  x: number;
  y: number;
  size: number;
  skin: string;
  top: string;
  legs: string;
  /** Hair or headgear. */
  hair: ReactNode;
  extra?: ReactNode;
}

const Hair = ({ d, fill }: { d: string; fill?: string }) => <path d={d} className="fill-neel" style={fill ? { fill } : undefined} />;

const SHORT = "M-38 0q-6-46 38-46q44 0 38 46q-6-20-14-24q-26 6-48-2q-10 8-14 26z";
const LONG = "M-40 40q-8-88 40-88t40 88h-10q4-44-4-60q-30 0-44-10q-12 12-14 28q-2 20 2 42z";
const TURBAN = "M-41-8q-8-46 41-48q49 2 41 48q-14-14-41-17q-27 3-41 17z";
const CAP = "M-40-14q0-34 40-34t40 34z";
const DUPATTA = "M0-52q48 0 46 54q0 40-10 62H24q14-40 8-66q-8-24-32-24t-32 24q-6 26 8 66h-12q-10-22-10-62q-2-54 46-54z";

/** In the order they turn up. The ones at the back are drawn first. */
const PEOPLE: Onlooker[] = [
  { x: 455, y: 205, size: 0.68, skin: "#b5713f", top: "#e9e2f5", legs: "#7a6bb0", hair: <Hair d={CAP} fill="white" /> },
  { x: 668, y: 208, size: 0.68, skin: "#c98f62", top: "#e05a86", legs: "#e05a86", hair: <Hair d={DUPATTA} fill="#f08a3c" /> },
  {
    x: 722,
    y: 198,
    size: 0.68,
    skin: "#a5653a",
    top: "#f3ead0",
    legs: "#6d7fb8",
    hair: <Hair d={SHORT} />,
    extra: (
      <g transform="translate(-30 112)">
        <path d="M-18 0h36l6 34h-48zM18 8l16-8M-10 0q0-14 10-14t10 14" fill="#c9ccd8" />
      </g>
    ),
  },
  { x: 18, y: 208, size: 0.68, skin: "#bd8150", top: "#4fa0a8", legs: "#4a4f8f", hair: <Hair d={TURBAN} fill="#e8618c" /> },
  { x: -64, y: 204, size: 0.68, skin: "#d9a273", top: "#f0b24a", legs: "#9a5a8f", hair: <Hair d={LONG} /> },
  { x: 694, y: 180, size: 0.5, skin: "#8f5a34", top: "#7fb069", legs: "#5d5a86", hair: <Hair d={SHORT} fill="#8d8494" /> },
  { x: 62, y: 182, size: 0.5, skin: "#c08a5c", top: "#d96c4a", legs: "#4a4f8f", hair: <Hair d={SHORT} /> },
  { x: 750, y: 182, size: 0.5, skin: "#c98f62", top: "#9b6bc4", legs: "#5d5a86", hair: <Hair d={LONG} /> },
];

const ARMS_UP = ["M-42 74q-28-14-26-66", "M42 74q28-14 26-66"];
const ARMS_DOWN = ["M-42 74q-15 24-12 48", "M42 74q15 24 12 48"];

function Person({ person, cheering }: { person: Onlooker; cheering: boolean }) {
  const { skin, top, legs, hair, extra } = person;
  const arms = cheering ? ARMS_UP : ARMS_DOWN;
  const hands = cheering ? [-68, 68].map((x) => [x, 4]) : [-54, 54].map((x) => [x, 124]);
  return (
    <>
      <Limb d="M-20 138v90" fill={legs} width={26} />
      <Limb d="M20 138v90" fill={legs} width={26} />
      <path d="M-13 34v24q13 10 26 0V34z" fill={skin} />
      {!cheering && arms.map((d) => <Limb key={d} d={d} fill={top} />)}
      <path d="M-46 150q-4-74 12-86q6-6 20-10h28q14 4 20 10q16 12 12 86z" fill={top} />
      {cheering && arms.map((d) => <Limb key={d} d={d} fill={top} />)}
      {hands.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="11" fill={skin} />
      ))}
      <path d="M-36-10q0-34 36-34t36 34v18q-2 36-36 38q-34-2-36-38z" fill={skin} />
      <circle cx="-14" cy="0" r="4" className="fill-neel" stroke="none" />
      <circle cx="14" cy="0" r="4" className="fill-neel" stroke="none" />
      <path d={cheering ? "M-13 17q13 20 26 0z" : "M-9 21q9 5 18 0"} className={cheering ? "fill-malai" : ""} />
      {hair}
      {!cheering && extra}
    </>
  );
}

interface CrowdProps {
  /** How many have gathered. */
  count: number;
  /** Bending closer to hear. */
  leaning?: boolean;
  cheering?: boolean;
}

/** People who stop to watch. Drawn in the scene's 760 x 420 space, behind the player. */
export function Crowd({ count, leaning = false, cheering = false }: CrowdProps) {
  const people = PEOPLE.slice(0, count);
  return (
    <g strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" fill="none" className="stroke-neel">
      {people
        .map((person, i) => ({ person, i }))
        .sort((a, b) => a.person.size - b.person.size)
        .map(({ person, i }) => (
          <g
            key={i}
            className="transition-transform duration-700"
            style={{
              transform: `translate(${person.x + (leaning ? Math.sign(560 - person.x) * 7 : 0)}px, ${person.y}px) rotate(${
                leaning ? Math.sign(560 - person.x) * 4 : 0
              }deg) scale(${person.size})`,
            }}
          >
            {/* Turning up has its own element: on the same one, the end of a cheer would make everyone turn up again. */}
            <g className="animate-turn-up" style={{ animationDelay: `${i * 70}ms` } as CSSProperties}>
              <g className={cheering ? "animate-hop" : ""} style={{ animationDelay: `${i * 70}ms` } as CSSProperties}>
                <Person person={person} cheering={cheering} />
              </g>
            </g>
          </g>
        ))}
    </g>
  );
}

export const CROWD_SIZE = PEOPLE.length;
