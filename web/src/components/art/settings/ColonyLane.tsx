import { Row } from "./kit";

/** Washing on a line. Each piece swings from its pegs. */
const Washing = ({ x, y, tones }: { x: number; y: number; tones: [string, string, string] }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 0q58 12 116 0" stroke="#8a6a5c" strokeWidth="2" />
    {[
      "M-12 0h24l8 10-7 6v24h-26V16l-7-6z",
      "M-13 0h26v44h-26z",
      "M-12 0h24l3 38H3L0 14-3 38h-12z",
    ].map((d, i) => (
      <g key={d} transform={`translate(${22 + i * 36} 5)`}>
        <path d={d} fill={tones[i]} className="origin-[0_0] animate-tip" style={{ animationDelay: `${-i * 0.9}s` }} />
      </g>
    ))}
  </g>
);

const Fan = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0-12V0" stroke="#7a5a4c" strokeWidth="3" />
    <path d="M-21 0h42" stroke="#7a5a4c" strokeWidth="5" className="animate-fan" />
  </g>
);

const Flat = ({ x, fill, top }: { x: number; fill: string; top: number }) => (
  <g transform={`translate(${x} 0)`}>
    <rect y={top} width="190" height={346 - top} fill={fill} />
    <rect x="-6" y={top - 8} width="202" height="12" fill="#fbe9d6" />
    {[top + 24, top + 124].map((y) => (
      <g key={y}>
        <rect x="24" y={y} width="60" height="58" fill="#fff1cf" />
        <Fan x={54} y={y + 14} />
        <rect x="112" y={y} width="42" height="58" fill="#c97f5c" />
        <path d={`M12 ${y + 34}h166v30H12z`} fill="#fbe9d6" fillOpacity="0.6" />
        <path d={Array.from({ length: 12 }, (_, i) => `M${18 + i * 14} ${y + 36}v26`).join("")} stroke="#d59a78" strokeWidth="3" />
        <path d={`M8 ${y + 34}h174M6 ${y + 66}h178`} stroke="#fbe9d6" strokeWidth="7" />
      </g>
    ))}
  </g>
);

const WaterTank = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-24 0v-34q0-8 24-8t24 8V0z" fill="#6d6488" />
    <path d="M-24-24h48M-24-12h48" stroke="#847aa2" strokeWidth="3" />
  </g>
);

const ToLet = () => (
  <g transform="translate(-352 0)">
    <path d="M0 432V322" stroke="#8a6a4c" strokeWidth="7" />
    <rect x="-46" y="276" width="92" height="56" rx="4" fill="#fff6dc" />
    <text y="300" textAnchor="middle" fontSize="21" fill="#b5442e" className="font-sign">
      TO-LET
    </text>
    <text y="321" textAnchor="middle" fontSize="13" fill="#5b4a6a" className="font-sign">
      2 कमरे, किचन
    </text>
  </g>
);

const Tulsi = () => (
  <g transform="translate(-296 432)">
    <path d="M-26 0v-12h52V0zM-20-12v-34h40v34z" fill="#e58a5a" />
    <path d="M-26-46h52v-9h-52z" fill="#fbe9d6" />
    <path d="M-7-22q7-14 14 0v10H-7z" fill="#a8532f" />
    <path d="M0-55v-22" stroke="#7a5a3c" strokeWidth="4" />
    {[
      [-14, -76],
      [14, -76],
      [0, -90],
      [-8, -66],
      [10, -64],
    ].map(([x, y]) => (
      <circle key={`${x},${y}`} cx={x} cy={y} r="12" fill={y < -80 ? "#8ac475" : "#73b061"} />
    ))}
  </g>
);

const Scooter = () => (
  <g transform="translate(396 420)">
    <path d="M-34-14q0-22 20-22h20l10-26h8M16-62l12 48" stroke="#4f9a9f" strokeWidth="9" />
    <path d="M-38-40h36v9h-36z" fill="#6b5a7a" />
    <path d="M-38-14q2-20 20-20h16v20z" fill="#6fbcc4" />
    <circle cx="-26" cy="-10" r="11" fill="#5b5478" />
    <circle cx="28" cy="-10" r="11" fill="#5b5478" />
  </g>
);

/** Flats with washing on every balcony, a tulsi by the gate and a room to let. */
export function ColonyLane() {
  return (
    <>
      <circle cx="0" cy="130" r="60" fill="#ffeeda" />
      <Flat x={-494} fill="#f2b896" top={118} />
      <Flat x={-286} fill="#eca98f" top={104} />
      <Flat x={-78} fill="#f2b896" top={130} />
      <Flat x={130} fill="#e9b07f" top={116} />
      <Flat x={338} fill="#eca98f" top={128} />
      <WaterTank x={-196} y={97} />
      <WaterTank x={214} y={109} />
      <Washing x={-300} y={152} tones={["#dd6f98", "#fff6dc", "#6f9fd8"]} />
      <Washing x={-470} y={262} tones={["#7cc4cc", "#f5c04f", "#8d7fd0"]} />
      <Washing x={190} y={166} tones={["#7fbb62", "#dd6f98", "#fff6dc"]} />
      <Washing x={330} y={270} tones={["#f5c04f", "#6fbcc4", "#e8795c"]} />
      <rect x="-520" y="345" width="1040" height="215" fill="#d99a72" />
      <rect x="-520" y="345" width="1040" height="14" fill="#c4835d" />
      <Row step={150}>
        <path d="M10 392h60M88 424h40M30 476h80" stroke="#c98860" strokeWidth="5" />
      </Row>
      <ToLet />
      <Tulsi />
      <Scooter />
    </>
  );
}
