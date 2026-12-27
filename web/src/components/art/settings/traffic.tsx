import { Wheels } from "./kit";

/** Vehicles seen from the side. They stand on y = 0 and face right. Only use one with words on it where it goes right. */

export const Car = ({ fill, roof }: { fill: string; roof: string }) => (
  <>
    <path d="M-34-38q6-22 20-22h26q16 0 26 22z" fill={roof} />
    <path d="M-26-38q4-15 14-15h10v15zM4-38v-15h8q12 0 18 15z" fill="#d9f0f6" />
    <path d="M-60-10v-14q0-14 16-14h84q22 0 24 18v10z" fill={fill} />
    <path d="M56-28h7v8h-7z" fill="#fff1b8" />
    <path d="M-60-26h6v8h-6z" fill="#d8402c" />
    <Wheels at={[-34, 36]} r={12} />
  </>
);

export const Bus = () => (
  <>
    <rect x="-104" y="-98" width="208" height="86" rx="10" fill="#e4604a" />
    <rect x="-104" y="-40" width="208" height="9" fill="#ffe08a" />
    <path d="M-92-86h30v32h-30zM-54-86h30v32h-30zM-16-86h30v32h-30zM22-86h30v32H22z" fill="#d9f0f6" />
    <path d="M66-86h32v40H66z" fill="#c9e6ee" />
    {[-78, -40, 36].map((x) => (
      <g key={x}>
        <circle cx={x} cy="-68" r="8" fill="#a5653a" />
        <path d={`M${x - 11}-54q0-8 11-8t11 8z`} fill="#fff6dc" />
      </g>
    ))}
    <text x="-20" y="-18" textAnchor="middle" fontSize="15" className="fill-malai font-sign">
      नगर बस सेवा
    </text>
    <Wheels at={[-64, 62]} r={15} />
  </>
);

export const AutoSide = () => (
  <>
    <path d="M-50-14v-46q2-20 24-20h38q14 0 24 24l14 32v10z" fill="#f3b423" />
    <path d="M-52-60q2-24 26-24h40q14 0 20 20l-16 4z" fill="#5a9c5a" />
    <path d="M-34-58h26v24h-26zM0-58h20l12 24H0z" fill="#fff6dc" />
    <circle cx="10" cy="-44" r="8" fill="#a5653a" />
    <path d="M-50-24h98v10h-98z" fill="#5a9c5a" />
    <Wheels at={[-32, 36]} r={11} />
  </>
);

export const Motorbike = ({ shirt, helmet }: { shirt: string; helmet: string }) => (
  <>
    <path d="M-28-14l20-14h26l12 14M18-28l8-16h-10" stroke="#4b4570" strokeWidth="6" />
    <path d="M-26-32h26l14-6 6 12h-42z" fill="#d8402c" />
    <path d="M-10-32l14 8-4 16" stroke="#5d72b8" strokeWidth="9" />
    <path d="M-20-32q-2-30 12-34q14 4 10 34z" fill={shirt} />
    <path d="M-4-56l24 12" stroke={shirt} strokeWidth="7" />
    <circle cx="-4" cy="-76" r="11" fill={helmet} />
    <path d="M0-80h8v8H0z" fill="#d9f0f6" />
    <Wheels at={[-28, 30]} r={12} />
  </>
);

export const Cycle = () => (
  <>
    {[-24, 24].map((x) => (
      <circle key={x} cx={x} cy="-14" r="13" stroke="#5b557e" strokeWidth="3.5" />
    ))}
    <path d="M-24-14l14-20h26l-18 20zM-10-34l-4-8M16-34l-2-12h10M16-34l8 20" stroke="#3f8f8f" strokeWidth="4" />
    <path d="M-10-42l14 14-6 18" stroke="#8a6a4c" strokeWidth="8" />
    <path d="M-20-42q0-28 14-30q12 4 6 30z" fill="#fff6dc" />
    <path d="M-2-64l16 18" stroke="#fff6dc" strokeWidth="7" />
    <circle cx="-2" cy="-82" r="10" fill="#b5713f" />
    <path d="M-13-83q0-13 11-13t11 11q-10-5-22 2z" fill="#4b3a5c" />
    <path d="M-44-44h18v14h-18z" fill="#c9ccd8" />
  </>
);

export const Metro = () => (
  <>
    {[-172, 0, 172].map((x) => (
      <g key={x} transform={`translate(${x} 0)`}>
        <rect x="-82" y="-40" width="164" height="38" rx="8" fill="#eef4f8" />
        <rect x="-82" y="-16" width="164" height="7" fill="#4aa3b8" />
        <path d="M-70-33h26v14h-26zM-34-33h26v14h-26zM8-33h26v14H8zM44-33h26v14H44z" fill="#7fb8cc" />
      </g>
    ))}
  </>
);
