import type { ReactNode } from "react";

export type ShopId = "sabzi" | "jacket" | "mobile";

export const spots = (count: number, step: number, from: number) => Array.from({ length: count }, (_, i) => from + i * step);

function Basket({ x, children }: { x: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} 292)`}>
      {children}
      <path d="M-46 0h92l-10 30h-72z" fill="#c98a3a" />
      <path d="M-42 11h84M-38 21h76M-22 1l4 28M0 1v28M22 1l-4 28" strokeWidth="2" />
    </g>
  );
}

const Tomato = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="14" className="fill-sindoor" />
    <path d="M-7-11q7 5 14 0M0-14v7" className="stroke-mehndi" strokeWidth="4" />
  </g>
);

const Jacket = ({ x, className }: { x: number; className: string }) => (
  <g transform={`translate(${x} 146)`}>
    <path d="M0-14v8M-24 6L0-6l24 12" />
    <path d="M-16 2l16 12L16 2l18 12 6 58-14 3-4-26v42h-44V49l-4 26-14-3 6-58z" className={className} />
    <path d="M0 14v77M-22 62h14M8 62h14" strokeWidth="2.5" />
  </g>
);

const Phone = ({ x, y, className }: { x: number; y: number; className: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-9" y="-40" width="18" height="40" rx="4" className={className} />
    <path d="M-2-6h4" strokeWidth="2" />
  </g>
);

/** What hangs behind the seller and what sits on the counter of each shop. Drawn in a 400 x 400 space. */
export const GOODS: Record<ShopId, { wall: ReactNode; counter: ReactNode }> = {
  sabzi: {
    wall: (
      <>
        {[58, 342].map((x) => (
          <g key={x} transform={`translate(${x} 128)`}>
            <g className="origin-[0_-8px] animate-sway">
              <path d="M0-8v74" strokeWidth="2" />
              <ellipse cy="14" rx="13" ry="11" className="fill-haldi" />
              {spots(4, 11, 30).map((y) => (
                <path key={y} d={`M0 ${y}q-16-2-20 9q14 3 20-6q6 9 20 6q-4-11-20-9z`} className="fill-mehndi" strokeWidth="2" />
              ))}
            </g>
          </g>
        ))}
      </>
    ),
    counter: (
      <>
        <Basket x={76}>
          {spots(5, 17, -34).map((x) => (
            <path key={x} d={`M${x} 4q-13-16 0-40q13 24 0 40z`} fill="#6b2a86" />
          ))}
          {spots(5, 17, -34).map((x) => (
            <path key={x} d={`M${x - 7}-29q7 5 14 0l-7-13z`} className="fill-mehndi" strokeWidth="2" />
          ))}
        </Basket>
        <Basket x={324}>
          {spots(2, 26, -13).map((x) => <Tomato key={x} x={x} y={-27} />)}
          {spots(4, 23, -34).map((x) => <Tomato key={x} x={x} y={-7} />)}
        </Basket>
      </>
    ),
  },
  jacket: {
    wall: (
      <>
        <path d="M28 132h344" strokeWidth="5" />
        <Jacket x={70} className="fill-sindoor" />
        <Jacket x={330} className="fill-mehndi" />
      </>
    ),
    counter: (
      <>
        {[
          { x: 34, tone: "fill-rani" },
          { x: 282, tone: "fill-haldi" },
        ].map(({ x, tone }) => (
          <g key={x}>
            <rect x={x} y="298" width="84" height="16" rx="7" className={tone} />
            <rect x={x + 5} y="282" width="74" height="16" rx="7" className="fill-malai" />
            <path d={`M${x + 58} 306h16M${x + 56} 290h14`} strokeWidth="2.5" />
          </g>
        ))}
      </>
    ),
  },
  mobile: {
    wall: (
      <>
        {[74, 326].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            {[186, 250].map((y, row) => (
              <g key={y}>
                {spots(3, 28, -28).map((at, i) => (
                  <Phone key={at} x={at} y={y} className={["fill-haldi", "fill-malai", "fill-rani"][(i + row) % 3]} />
                ))}
                <rect x="-46" y={y} width="92" height="8" className="fill-malai" />
              </g>
            ))}
          </g>
        ))}
      </>
    ),
    counter: (
      <>
        <path d="M34 314v-40h94v40z" className="fill-malai" />
        <path d="M34 286h94" strokeWidth="2" />
        <path d="M44 314l6-20h16l-6 20zM74 314l6-20h16l-6 20zM104 314l6-20h14l-6 20z" className="fill-mor" strokeWidth="2.5" />
        <rect x="330" y="284" width="30" height="30" rx="5" className="fill-malai" />
        <path d="M338 284v-9M352 284v-9" strokeWidth="4" />
        <path d="M330 300q-22 0-20-12t-20-8q-14 8-4 20t-14 14" />
      </>
    ),
  },
};
