import type { CSSProperties } from "react";
import { Row } from "./kit";

const Mannequin = ({ x, fill }: { x: number; fill: string }) => (
  <g transform={`translate(${x} 0)`}>
    <circle cy="250" r="9" fill="#f3e3d2" />
    <path d="M-15 264q15-8 30 0l4 36h-38z" fill={fill} />
    <path d="M-8 300v32M8 300v32" stroke="#f3e3d2" strokeWidth="8" />
    <path d="M-16 336h32" stroke="#c79ab8" strokeWidth="5" />
  </g>
);

const RIDERS = [
  { shirt: "#6fbcc4", hair: "#4b3a5c" },
  { shirt: "#f3a63a", hair: "#7a4a35" },
  { shirt: "#8d7fd0", hair: "#4b3a5c" },
  { shirt: "#e8795c", hair: "#4b3a5c" },
];
const RIDE_SECONDS = 12;

/** From the mall floor up to the first floor, off to the left. */
function Escalator() {
  return (
    <g>
      <clipPath id="escalator">
        <path d="M-520 60h340v262l-190-128h-150z" />
      </clipPath>
      <path d="M-150 350h-70L-400 206h60z" fill="#b9a6cf" />
      <path d="M-164 340L-352 208" stroke="#d9cbe8" strokeWidth="9" strokeDasharray="10 7" strokeLinecap="butt" />
      <g clipPath="url(#escalator)">
        {RIDERS.map(({ shirt, hair }, i) => (
          <g
            key={shirt}
            style={
              {
                "--from": "translate(-130px, 366px)",
                "--to": "translate(-430px, 156px)",
                animation: `travel ${RIDE_SECONDS}s linear ${(-RIDE_SECONDS * i) / RIDERS.length}s infinite`,
              } as CSSProperties
            }
          >
            <path d="M-6 0v-28M6 0v-28" stroke="#6d6aa8" strokeWidth="9" />
            <path d="M-14-26q-2-34 14-36q16 2 14 36z" fill={shirt} />
            <circle cy="-74" r="11" fill="#c08a5c" />
            <path d="M-12-74q0-14 12-14t12 14q-12-8-24 0z" fill={hair} />
            {i % 2 === 0 && <path d="M12-34h16v20H12z" fill="#fff6dc" />}
          </g>
        ))}
      </g>
      <path d="M-184 300L-372 168" stroke="#7d6ba3" strokeWidth="8" />
      <path d="M-184 300l-8 40L-380 208l8-40z" fill="white" fillOpacity="0.4" />
    </g>
  );
}

const Banner = ({ x, drop = 132 }: { x: number; drop?: number }) => (
  <g transform={`translate(${x} 0)`}>
    <g className="origin-[0_0] animate-sway">
      <path d={`M-24 0v${drop - 62}M24 0v${drop - 62}`} stroke="#c79ab8" strokeWidth="2.5" />
      <path d={`M-38 ${drop - 62}h76v78l-38-16-38 16z`} fill="#dd4c86" />
      <text y={drop - 34} textAnchor="middle" fontSize="19" className="fill-malai font-sign">
        SALE
      </text>
      <text y={drop - 10} textAnchor="middle" fontSize="24" className="fill-malai font-sign">
        50%
      </text>
    </g>
  </g>
);

/** Two floors of shop windows, an escalator that never stops, and a floor polished like a mirror. */
export function Mall() {
  return (
    <>
      <Row step={208}>
        <rect x="14" y="84" width="180" height="96" rx="4" fill="#fdf2fa" />
        <rect x="14" y="84" width="180" height="20" fill="#d9a3c6" />
        <path d="M30 122h40v58H30zM138 122h40v58h-40z" fill="#eccfe2" />
        <rect x="14" y="224" width="180" height="118" rx="4" fill="#fdf2fa" />
        <rect x="14" y="224" width="180" height="16" fill="#c98dba" />
        <path d="M40 342L96 240M64 342l56-102" stroke="white" strokeWidth="10" />
      </Row>
      <Row step={208}>
        <Mannequin x={46} fill="#6fbcc4" />
        <Mannequin x={92} fill="#f0a35c" />
        <Mannequin x={150} fill="#a68ad8" />
      </Row>
      <rect x="-520" y="196" width="1040" height="20" fill="#e3b3d3" />
      <rect x="-520" y="160" width="1040" height="36" fill="white" fillOpacity="0.5" />
      <path d="M-520 160H520" stroke="#b98bb0" strokeWidth="5" />
      <rect x="-520" y="345" width="1040" height="215" fill="#ead9ec" />
      <path d="M-520 372H520M-520 412H520M-520 470H520" stroke="#d6bfdb" strokeWidth="3" />
      <path d="M-400 345l-110 215M-250 345l-70 215M-90 345l-26 215M90 345l26 215M250 345l70 215M400 345l110 215" stroke="#d6bfdb" strokeWidth="3" />
      <path d="M-440 352h60l-20 60h-60zM200 352h50l16 70h-54zM330 352h40l26 60h-44z" fill="white" fillOpacity="0.45" />
      <Escalator />
      <Banner x={226} />
      <Banner x={350} drop={150} />
    </>
  );
}
