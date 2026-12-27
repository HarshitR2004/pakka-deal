import { Passing, Row, Wheels } from "./kit";

const TARPS = ["#7fbf8a", "#f08f6b", "#6fbcc4", "#ee8fb0"];

const Heap = ({ x, y, fill, shade }: { x: number; y: number; fill: string; shade: string }) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 1, 2, 3].flatMap((row) =>
      Array.from({ length: 5 - row }, (_, i) => (
        <circle key={`${row}-${i}`} cx={(i - (4 - row) / 2) * 17} cy={-8 - row * 13} r="9.5" fill={(i + row) % 2 ? fill : shade} />
      )),
    )}
    <path d="M-52-6H52L44 12H-44z" fill="#b9824a" />
  </g>
);

const Sack = ({ x, y, fill, shade }: { x: number; y: number; fill: string; shade: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-30-50q30-24 60 0z" fill={fill} />
    <path d="M-20-56h10M-4-61h10M10-55h10" stroke={shade} strokeWidth="6" />
    <path d="M-34-48q34 10 68 0q8 26 2 48q-36 8-72 0q-6-22 2-48z" fill="#d3a868" />
    <path d="M-36-50q36 14 72 0v9q-36 14-72 0z" fill="#b98c4c" />
    <path d="M-20-32l4 28M0-29v28M20-32l-4 28" stroke="#c2965a" strokeWidth="2.5" />
  </g>
);

const Scale = () => (
  <g transform="translate(-262 150)">
    <path d="M0-26v26M0-26l-84 246M0-26l84 246" stroke="#a9773f" strokeWidth="6" />
    <g className="animate-tip">
      <path d="M-52 0H52" stroke="#8a6a3c" strokeWidth="6" />
      {[-50, 50].map((x) => (
        <g key={x}>
          <path d={`M${x} 0l-22 46M${x} 0l22 46`} stroke="#a98a58" strokeWidth="2" />
          <path d={`M${x - 26} 46h52q-6 16-26 16t-26-16z`} fill="#8b93a8" />
        </g>
      ))}
      <path d="M-66 46q16-18 32 0z" fill="#e2573c" />
      <path d="M42 46v-14h16v14z" fill="#5f6a86" />
    </g>
  </g>
);

const Handcart = () => (
  <>
    <path d="M-60-30h112l-8 14h-96z" fill="#b0713a" />
    <path d="M-60-30l-34-14" stroke="#b0713a" strokeWidth="6" />
    {[-40, -18, 4, 26].map((x, i) => (
      <circle key={x} cx={x} cy="-42" r="14" fill={i % 2 ? "#9bcf7a" : "#7fbb62"} />
    ))}
    {[-28, -6, 14].map((x) => (
      <circle key={x} cx={x} cy="-62" r="13" fill="#b3dc92" />
    ))}
    <Wheels at={[-30, 24]} r={14} />
    <path d="M-112 0l8-36M-96 0l-6-36" stroke="#6a78b5" strokeWidth="10" />
    <path d="M-116-34q-2-40 14-42q16 2 12 42z" fill="#f4ead2" />
    <path d="M-100-66l12 20" stroke="#f4ead2" strokeWidth="9" />
    <circle cx="-101" cy="-90" r="13" fill="#b5713f" />
    <path d="M-115-92q2-16 15-16t14 14q-14-6-29 2z" fill="#e2573c" />
  </>
);

/** A vegetable market: tarpaulin roofs, heaps on the ground, jute sacks and a scale that never settles. */
export function Mandi() {
  return (
    <>
      <circle cx="300" cy="120" r="66" fill="#ffe797" />
      <Row step={260}>
        <path d="M0 345V170h64v-34h58v50h44q34-44 68 0h26v159z" fill="#fdc84a" />
        <path d="M18 190h12v18H18zM40 190h12v18H40zM80 156h12v18H80zM184 200q16-20 32 0v22h-32z" fill="#ffe08a" />
      </Row>
      <rect x="-800" y="345" width="1600" height="215" fill="#d9a05c" />
      <Row step={210}>
        <path d="M24 376h70M130 402h46M40 452h60M140 500h80" stroke="#c98e4b" strokeWidth="6" />
      </Row>
      <Row step={174}>
        <path d="M14 212v134M160 212v134" stroke="#b98042" strokeWidth="6" />
        <path d="M22 306h130v40H22z" fill="#c98f4f" />
      </Row>
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i} transform={`translate(${-800 + i * 174} 0)`}>
          {[40, 66, 92, 118, 136].map((x, n) => (
            <circle key={x} cx={x} cy="300" r="13" fill={["#e8795c", "#8fc574", "#f3b23f"][(i + (n >> 1)) % 3]} />
          ))}
          <g className="origin-[87px_190px] animate-sway">
            <path d="M-6 226q40-40 93-42q53 2 93 42q-24 14-46 0q-24 16-47 0q-23 16-47 0q-22 14-46 0z" fill={TARPS[i % 4]} />
            <path d="M40 200q-10 12-12 28M87 184v44M134 200q10 12 12 28" stroke="white" strokeOpacity="0.45" strokeWidth="5" />
          </g>
        </g>
      ))}
      <Passing y={372} seconds={26} ahead={8}>
        <Handcart />
      </Passing>
      <Scale />
      <Heap x={-318} y={372} fill="#e8573d" shade="#d4482f" />
      <Heap x={-436} y={376} fill="#b7568a" shade="#a2467a" />
      <Sack x={-374} y={432} fill="#c98a5a" shade="#a96c40" />
      <Sack x={-302} y={440} fill="#d8402c" shade="#b02c1c" />
      <Sack x={-446} y={436} fill="#7fb95e" shade="#5f9a42" />
      <Heap x={330} y={384} fill="#7fbb62" shade="#69a64e" />
      <Heap x={420} y={392} fill="#f3a63a" shade="#e2922a" />
    </>
  );
}
