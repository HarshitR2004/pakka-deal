import { spots } from "../Goods";
import type { PlaceProps } from "../Stall";
import { Sign } from "./Sign";

/** The auto itself, seen from the front, with the driver behind the handlebar. */
export function Auto({ sign, stars, children }: PlaceProps) {
  return (
    <>
      {[62, 338].map((x) => (
        <rect key={x} x={x - 15} y="336" width="30" height="62" rx="11" className="fill-neel" />
      ))}
      <path d="M44 312l22-196q8-62 70-62h128q62 0 70 62l22 196z" className="fill-haldi" />
      <path d="M66 116q8-62 70-62h128q62 0 70 62l3 26H63z" fill="#352a7d" />
      <path d="M86 316l14-182q2-18 20-18h160q18 0 20 18l14 182z" className="fill-malai" />
      <path d="M112 168l30-46M100 226l22-34" className="stroke-white" strokeWidth="7" />
      <g transform="translate(284 118)">
        <g className="origin-[0_0] animate-sway">
          <path d="M0 0v52" strokeWidth="2" />
          <ellipse cy="18" rx="10" ry="12" className="fill-haldi" />
          {spots(3, 8, 34).map((y) => (
            <path key={y} d={`M-11 ${y + 4}q10-9 22 0q-12 5-22 0z`} className="fill-mehndi" strokeWidth="2" />
          ))}
        </g>
      </g>
      {children}
      <path d="M62 206l-34-14M338 206l34-14" strokeWidth="6" />
      <rect x="8" y="152" width="28" height="48" rx="10" className="fill-malai" />
      <rect x="364" y="152" width="28" height="48" rx="10" className="fill-malai" />
      <path d="M118 304h164M118 304q-14 0-20 12M282 304q14 0 20 12" strokeWidth="9" />
      <path d="M118 304h28M254 304h28" className="stroke-sindoor" strokeWidth="6" />
      <path d="M44 312h312q14 0 14 18l-6 36q-3 14-18 14H54q-15 0-18-14l-6-36q0-18 14-18z" className="fill-mehndi" />
      <path d="M32 338h336" className="stroke-haldi" strokeWidth="7" />
      {[72, 328].map((x) => (
        <g key={x}>
          <circle cx={x} cy="346" r="22" className="fill-malai" />
          <circle cx={x} cy="346" r="12" className="fill-haldi" strokeWidth="2" />
        </g>
      ))}
      <path d="M176 380h48v18h-48z" className="fill-neel" />
      <rect x="84" y="262" width="48" height="50" rx="6" className="fill-sindoor" />
      <rect x="91" y="269" width="34" height="16" rx="2" className="fill-malai" />
      <path d="M97 277h22M97 298h8M112 298h8" strokeWidth="2.5" />
      <path d="M282 296q-12 2-12-8t12-9q18-2 24-12l12 35q-12-6-24-6z" className="fill-haldi" />
      <circle cx="274" cy="288" r="11" className="fill-neel" />
      <Sign stars={stars} seller="auto" y={86}>
        {sign}
      </Sign>
    </>
  );
}
