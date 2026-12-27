import { Row } from "./kit";

const Lift = () => (
  <g transform="translate(-300 0)">
    <rect x="-62" y="176" width="124" height="170" fill="#9db6cc" />
    <rect x="-50" y="190" width="100" height="156" fill="#fff1c4" />
    <circle cy="244" r="13" fill="#b5713f" />
    <path d="M-14 242q0-16 14-16t14 16q-12-8-28 0z" fill="#4b3a5c" />
    <path d="M-20 310v-30q0-20 20-20t20 20v30z" fill="#6a78b5" />
    <path d="M-10 346v-38M10 346v-38" stroke="#4b4570" strokeWidth="13" strokeLinecap="butt" />
    <rect x="-50" y="190" width="50" height="156" fill="#c4d3e0" className="origin-[-50px_0] animate-lift-door" />
    <rect y="190" width="50" height="156" fill="#b7c8d7" className="origin-[50px_0] animate-lift-door" />
    <rect x="-20" y="152" width="40" height="20" rx="4" fill="#54507a" />
    <path d="M-6 166l6-8 6 8z" fill="#ffd35c" className="animate-glow" />
  </g>
);

/** A made-up company: a gulmohar flower. */
const Logo = () => (
  <g transform="translate(-288 108)">
    {[0, 72, 144, 216, 288].map((angle) => (
      <ellipse key={angle} cy="-13" rx="8" ry="12" transform={`translate(-62 0) rotate(${angle})`} fill="#ee7a5a" />
    ))}
    <circle cx="-62" r="6" fill="#ffd35c" />
    <text x="-34" y="9" fontSize="28" fill="#3f6f94" className="font-sign">
      गुलमोहर
    </text>
  </g>
);

const Clock = () => (
  <g transform="translate(232 118)">
    <circle r="31" fill="white" />
    <circle r="31" stroke="#7f9fbb" strokeWidth="6" />
    <path d="M0-22v5M0 22v-5M-22 0h5M22 0h-5" stroke="#7f9fbb" strokeWidth="3" />
    <path d="M0 0l10 8" stroke="#4b4570" strokeWidth="5" />
    <path d="M0 0v-20" stroke="#4b4570" strokeWidth="3" style={{ animation: "turn 20s linear infinite" }} />
  </g>
);

const WaitingChair = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 428)`}>
    <path d="M-18 0v-24M18 0v-24" stroke="#7f8fa8" strokeWidth="5" />
    <rect x="-24" y="-70" width="48" height="38" rx="8" fill="#5f8fc0" />
    <rect x="-27" y="-36" width="54" height="13" rx="6" fill="#4f7dad" />
  </g>
);

const Plant = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 430)`}>
    <path d="M0-34q-30-24-34-60q28 10 34 60q-4-50 6-78q18 34-6 78q8-40 38-52q-2 34-38 52z" fill="#7fbb84" />
    <path d="M-18-36h36L12 0h-24z" fill="#fff6dc" />
  </g>
);

/** The reception of a glass tower, high above the city. */
export function GlassOffice() {
  return (
    <>
      <Row step={260}>
        <rect x="8" y="64" width="244" height="238" fill="#b9e0f2" />
        <path d="M8 302v-70h36v-46h44v72h30v-104h46v64h34v-36h54v120z" fill="#93bfdc" />
        <path d="M58 200h10v12H58zM58 222h10v12H58zM130 170h10v12h-10zM130 194h10v12h-10zM130 218h10v12h-10zM212 200h10v12h-10zM212 224h10v12h-10z" fill="#d3ecf7" />
        <path d="M0 60v244M130 60v244M0 150h260" stroke="white" strokeWidth="8" />
      </Row>
      <rect x="-800" y="302" width="1600" height="44" fill="#eef5f9" />
      <rect x="-376" y="76" width="184" height="66" rx="8" fill="white" />
      <Logo />
      <Lift />
      <Clock />
      <rect x="-800" y="345" width="1600" height="215" fill="#86abcb" />
      <Row step={130}>
        <path d="M0 380h65v44H0zM65 424h65v56H65zM0 480h65v80H0z" fill="#7ea3c4" />
      </Row>
      <Plant x={-398} />
      <WaitingChair x={-344} />
      <WaitingChair x={-286} />
    </>
  );
}

/** The low wall that colleagues look over. It stands in front of them. */
export const Partition = () => (
  <svg viewBox="0 0 150 110" aria-hidden className="absolute bottom-0 left-full w-[calc(150*var(--u))]">
    <rect y="8" width="150" height="102" fill="#a9cbe2" />
    <path d="M74 12v98" stroke="#8fb6d2" strokeWidth="3" />
    <rect width="150" height="10" rx="3" fill="#fff6dc" />
    <path d="M16 28h34v26H16zM94 26h28v34H94z" fill="#ffd35c" />
  </svg>
);
