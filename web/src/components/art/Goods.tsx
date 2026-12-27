import type { ReactNode } from "react";
import type { SellerId } from "@/content/levels";

const spots = (count: number, step: number, from: number) => Array.from({ length: count }, (_, i) => from + i * step);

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

/** What hangs behind the seller and what sits on the counter. Drawn in the Stall's 400 x 400 space. */
export const GOODS: Record<SellerId, { wall: ReactNode; counter: ReactNode }> = {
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
  auto: {
    wall: (
      <>
        <path d="M20 250q90-26 180-8t180-10v88H20z" className="fill-mehndi" />
        <path d="M66 320l12-172q4-34 42-34h160q38 0 42 34l12 172z" className="fill-neel" />
        <path d="M92 320l10-158q2-20 22-20h152q20 0 22 20l10 158z" className="fill-malai" />
        <path d="M66 226l-26-12M334 226l26-12" strokeWidth="5" />
        <rect x="24" y="182" width="24" height="40" rx="9" className="fill-malai" />
        <rect x="352" y="182" width="24" height="40" rx="9" className="fill-malai" />
        <g transform="translate(276 142)">
          <g className="origin-[0_0] animate-sway">
            <path d="M0 0v58" strokeWidth="2" />
            <ellipse cy="22" rx="10" ry="12" className="fill-haldi" />
            {spots(3, 9, 40).map((y) => (
              <path key={y} d={`M-11 ${y + 4}q10-9 22 0q-12 5-22 0z`} className="fill-mehndi" strokeWidth="2" />
            ))}
          </g>
        </g>
      </>
    ),
    counter: (
      <>
        <path d="M112 298h176M112 298q-16 0-22 12M288 298q16 0 22 12" strokeWidth="8" />
        <path d="M112 298h30M258 298h30" className="stroke-sindoor" strokeWidth="5" />
        <rect x="32" y="262" width="54" height="52" rx="6" className="fill-sindoor" />
        <rect x="39" y="270" width="40" height="18" rx="2" className="fill-malai" />
        <path d="M46 279h26M46 300h10M64 300h8" strokeWidth="2.5" />
        <path d="M59 262v-12h24v12" className="fill-haldi" />
        <path d="M312 300q-14 2-14-8t14-10q22-2 30-14l14 40q-14-6-28-6z" className="fill-haldi" />
        <circle cx="304" cy="291" r="13" className="fill-neel" />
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
  landlord: {
    wall: (
      <>
        <rect x="32" y="126" width="84" height="104" className="fill-haldi" />
        <circle cx="86" cy="172" r="17" className="fill-sindoor" />
        <path d="M32 204q18-14 40-4t44-6v36H32z" className="fill-mehndi" />
        <path d="M74 126v104" strokeWidth="5" />
        <rect x="32" y="126" width="84" height="104" strokeWidth="6" />
        <path d="M24 234h100v10H24zM24 274h100v8H24z" className="fill-malai" />
        <path d={spots(7, 14, 32).map((x) => `M${x} 244v30`).join("")} />
        <path d="M288 322V160q0-28 40-28t40 28v162z" className="fill-sindoor" strokeWidth="5" />
        <path d="M328 134v188M298 176h20v46h-20zM338 176h20v46h-20zM298 240h20v46h-20zM338 240h20v46h-20z" strokeWidth="2.5" />
        <circle cx="320" cy="232" r="4" className="fill-haldi" />
        <circle cx="336" cy="232" r="4" className="fill-haldi" />
      </>
    ),
    counter: (
      <>
        <path d="M34 314l10-36h62l-6 36z" className="fill-malai" />
        <path d="M52 288h42M50 296h42M48 304h20" strokeWidth="2" />
        <path d="M340 286h26l-4 28h-18z" fill="#c98a3a" />
        <path d="M348 278q-5-6 0-12M359 278q-5-6 0-12" strokeWidth="2.5" />
        <path d="M290 298h38v14h-7v-7h-6v7h-7v-7h-18z" className="fill-haldi" />
        <circle cx="282" cy="301" r="12" className="fill-haldi" />
        <circle cx="280" cy="301" r="3.5" className="fill-malai" />
      </>
    ),
  },
  hr: {
    wall: (
      <>
        <rect x="36" y="142" width="74" height="56" rx="3" className="fill-malai" />
        <path d="M50 158h46M50 169h46M50 180h24" strokeWidth="2.5" />
        <circle cx="330" cy="168" r="28" className="fill-malai" />
        <path d="M330 152v16l11 7" />
      </>
    ),
    counter: (
      <>
        <path d="M40 314l8-46h76l8 46z" className="fill-malai" />
        <circle cx="86" cy="291" r="6" className="fill-haldi" />
        <path d="M298 286h34v28h-34zM332 292q14-1 14 8t-14 8" className="fill-sindoor" />
        <path d="M308 278q-5-6 0-12M322 278q-5-6 0-12" strokeWidth="2.5" />
      </>
    ),
  },
};
