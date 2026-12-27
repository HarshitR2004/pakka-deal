import { Row } from "./kit";

const COVERS = ["#ee8fb0", "#7cc4cc", "#f5c04f", "#9d8ddb", "#8fc98a", "#f0906c"];

interface BoardProps {
  x: number;
  y: number;
  width: number;
  fill: string;
  lit?: boolean;
  children: string;
}

/** A shop board. A lit one has bulbs along its edges, which fade in and out. */
const Board = ({ x, y, width, fill, lit = false, children }: BoardProps) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width={width} height="32" rx="4" fill={fill} />
    <text x={width / 2} y="23" textAnchor="middle" fontSize="18" className="fill-malai font-sign">
      {children}
    </text>
    {lit && (
      <path
        d={`M5 3H${width - 4}M5 29H${width - 4}`}
        stroke="#fff3b0"
        strokeWidth="4"
        strokeDasharray="0.1 10"
        className="animate-glow"
      />
    )}
  </g>
);

/** Rows of phone covers on hooks. */
const Covers = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 232)`}>
    <rect x="-8" y="-8" width="150" height="112" rx="4" fill="#f3eefc" />
    {Array.from({ length: 18 }, (_, i) => (
      <g key={i} transform={`translate(${(i % 6) * 23} ${Math.floor(i / 6) * 34})`}>
        <rect width="17" height="28" rx="4" fill={COVERS[(i * 5 + Math.floor(i / 6)) % 6]} />
        <circle cx="5" cy="6" r="2.4" fill="white" />
      </g>
    ))}
  </g>
);

const Screens = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 236)`}>
    {[0, 1].map((row) => (
      <g key={row} transform={`translate(0 ${row * 50})`}>
        <rect width="70" height="42" rx="4" fill="#54507a" />
        <rect x="5" y="5" width="60" height="32" fill={row ? "#8fe0c8" : "#8fc8f5"} className="animate-glow" style={{ animationDelay: `${-row * 1.1}s` }} />
        <path d={row ? "M12 30l12-14 10 8 14-14 10 20z" : "M10 34q20-22 50 0z"} fill="white" fillOpacity="0.6" />
      </g>
    ))}
  </g>
);

/** A lane of tiny phone shops under stacked boards and a tangle of wires. */
export function ElectronicsLane() {
  return (
    <>
      <Row step={260}>
        <rect x="6" y="56" width="248" height="290" fill="#b7a8e0" />
        <path d="M30 74h34v26H30zM112 74h34v26h-34zM194 74h34v26h-34z" fill="#d9cff2" />
        <path d="M14 216h232v130H14z" fill="#8f7fc4" />
      </Row>
      <Covers x={-364} />
      <Screens x={-206} />
      <Covers x={214} />
      <Screens x={372} />
      <Board x={-376} y={70} width={150} fill="#d65a8a" lit>
        मोबाइल रिपेयर
      </Board>
      <Board x={-352} y={108} width={118} fill="#3f94a0">
        चार्जर ₹99
      </Board>
      <Board x={-388} y={146} width={104} fill="#e07a45">
        सिम कार्ड
      </Board>
      <Board x={-276} y={146} width={92} fill="#6a5bb5" lit>
        कवर
      </Board>
      <Board x={-370} y={184} width={176} fill="#4f9a62">
        सेकंड हैंड फ़ोन
      </Board>
      <Board x={196} y={74} width={120} fill="#e07a45" lit>
        ईयरफ़ोन
      </Board>
      <Board x={324} y={90} width={108} fill="#4f9a62">
        बैटरी
      </Board>
      <Board x={190} y={114} width={126} fill="#6a5bb5">
        स्क्रीन गार्ड
      </Board>
      <Board x={204} y={154} width={160} fill="#d65a8a">
        पुराना दो, नया लो
      </Board>
      <Board x={330} y={192} width={110} fill="#3f94a0" lit>
        लैपटॉप
      </Board>
      <g stroke="#5b4f8c" strokeWidth="2.5" opacity="0.6">
        <path d="M-520 66Q-300 130-80 62T300 74T520 60M-520 78Q-260 160 0 74T520 84M-520 58Q-340 92-190 60Q40 130 260 60T520 72M-240 60q30 60 6 80t30 34M170 64q-26 40 4 60t-14 40" />
        <circle cx="-236" cy="98" r="13" />
        <circle cx="-232" cy="102" r="9" />
        <circle cx="180" cy="94" r="12" />
      </g>
      <rect x="-520" y="345" width="1040" height="215" fill="#a597cb" />
      <Row step={104}>
        <path d="M0 345v215M0 382h104M52 382v44M0 426h104M0 480h104M52 480v80" stroke="#9385bd" strokeWidth="3" />
      </Row>
    </>
  );
}
