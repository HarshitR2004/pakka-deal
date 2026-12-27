import { spots } from "../Goods";
import type { PlaceProps } from "../Stall";
import { Sign } from "./Sign";

/** A house with a flat to let, and the landlord behind the boundary wall. */
export function House({ sign, stars, children }: PlaceProps) {
  return (
    <>
      <path d="M340 62V34q0-12 26-12t26 12v28z" fill="#352a7d" />
      <path d="M340 42h52" className="stroke-malai" strokeWidth="2" />
      <rect x="20" y="86" width="360" height="236" fill="#8fc9bd" />
      <path d="M20 98h360" strokeWidth="2" />
      <rect x="8" y="60" width="384" height="28" rx="4" className="fill-malai" />
      <path d={spots(15, 26, 20).map((x) => `M${x} 66v16`).join("")} strokeWidth="2" />

      <rect x="36" y="128" width="84" height="100" className="fill-haldi" />
      <path d="M36 128h28q2 50-20 74l-8 4zM120 128H92q-2 50 20 74l8 4z" className="fill-rani" strokeWidth="2" />
      <path d="M78 128v100M36 178h84" strokeWidth="2.5" />
      <rect x="36" y="128" width="84" height="100" strokeWidth="6" />
      <path d="M26 122q52-20 104 0l-4 10H30z" className="fill-sindoor" />
      <path d="M28 234h100v10H28zM28 278h100v8H28z" className="fill-malai" />
      <path d={spots(7, 14, 36).map((x) => `M${x} 244v34`).join("")} />
      <path d="M46 234q-12-16-2-26q4 10 10 12q0-12 8-16q6 14-2 30z" className="fill-mehndi" strokeWidth="2.5" />

      <path d="M282 322V164q0-32 42-32t42 32v158z" className="fill-sindoor" strokeWidth="5" />
      <path d="M324 134v188M294 178h20v46h-20zM334 178h20v46h-20zM294 242h20v46h-20zM334 242h20v46h-20z" strokeWidth="2.5" />
      <circle cx="317" cy="234" r="4" className="fill-haldi" />
      <circle cx="331" cy="234" r="4" className="fill-haldi" />
      {spots(5, 18, 288).map((x, i) => (
        <circle key={x} cx={x} cy={140 + (i % 2 ? 8 : 4)} r="6" className={i % 2 ? "fill-malai" : "fill-haldi"} strokeWidth="2" />
      ))}
      {children}

      <rect x="8" y="320" width="384" height="78" fill="#d9703c" />
      <path
        d="M8 346h384M8 372h384M48 326v20M104 326v20M296 326v20M352 326v20M24 346v26M80 346v26M320 346v26M376 346v26M48 372v26M104 372v26M296 372v26M352 372v26"
        strokeWidth="2"
      />
      <rect x="2" y="310" width="396" height="16" rx="4" className="fill-malai" />
      <path d="M36 312l10-34h62l-6 34z" className="fill-malai" />
      <path d="M54 288h42M52 296h42M50 304h20" strokeWidth="2" />
      <path d="M340 284h26l-4 28h-18z" fill="#c98a3a" />
      <path d="M348 276q-5-6 0-12M359 276q-5-6 0-12" strokeWidth="2.5" />
      <path d="M296 296h34v14h-7v-7h-6v7h-7v-7h-14z" className="fill-haldi" />
      <circle cx="288" cy="299" r="12" className="fill-haldi" />
      <circle cx="286" cy="299" r="3.5" className="fill-malai" />
      <Sign stars={stars} seller="landlord">{sign}</Sign>
    </>
  );
}
