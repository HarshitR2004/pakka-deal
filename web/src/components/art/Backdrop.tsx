import type { ReactNode } from "react";

/** Repeats a drawing across a scene much wider than the stall, so that it fills any window. */
const Row = ({ step, children }: { step: number; children: ReactNode }) =>
  Array.from({ length: Math.ceil(2800 / step) }, (_, i) => (
    <g key={i} transform={`translate(${-1000 + i * step} 0)`}>
      {children}
    </g>
  ));

const FAR = "#fbb01c";
const NEAR = "#f59c1a";
const DEEP = "#e8851a";
const PALE = "#ffd35c";

const Skyline = () => (
  <>
    <circle cx="610" cy="60" r="84" fill={PALE} />
    <Row step={430}>
    <path d="M0 320V150h70v-40h60v70h50v-50q40-46 80 0v60h50v-90h64v60h56v160z" fill={FAR} />
    <path d="M208 94l12-22 12 22M342 100V74h10v26" stroke={FAR} strokeWidth="5" />
    <path
      d="M18 172h12v18H18zM42 172h12v18H42zM84 134h12v18H84zM106 134h12v18h-12zM204 146q16-22 32 0v24h-32zM326 124h12v18h-12zM350 124h12v18h-12zM326 156h12v18h-12zM390 184h14v18h-14z"
      fill={PALE}
    />
    </Row>
  </>
);

function Market() {
  return (
    <>
      <Skyline />
      <Row step={300}>
        <path d="M6 320V196h134v124zM156 320V182h134v138z" fill={NEAR} />
        <path d="M0 196h146l-8 32H8zM150 182h146l-8 32H158z" fill={DEEP} />
        <path d="M24 196h24v32H26zM73 196h24v32H73zM122 196h24l-8 32h-16zM174 182h24v32h-22zM223 182h24v32h-24zM272 182h24l-8 32h-16z" fill={PALE} />
        <path d="M24 250h98v70H24zM174 238h98v82h-98z" fill={DEEP} />
        <path d="M24 270h98M174 262h98" stroke={NEAR} strokeWidth="5" />
      </Row>
      <Row step={200}>
        <path d="M0 78q100 46 200 0" stroke="#1d1458" strokeWidth="1.5" />
        {[20, 60, 100, 140, 180].map((x, i) => (
          <path
            key={x}
            d={`M${x - 11} ${78 + 23 * (1 - ((x - 100) / 100) ** 2)}h22l-11 22z`}
            className={["fill-rani", "fill-malai", "fill-mor", "fill-sindoor", "fill-mehndi"][i]}
          />
        ))}
      </Row>
      <rect x="-1000" y="318" width="2800" height="140" fill={DEEP} />
    </>
  );
}

/** The bazaar behind the characters on the home page, drawn far past the edges of its 760 x 420 space. */
export const Backdrop = () => (
  <g fill="none" stroke="none" strokeLinecap="round" strokeLinejoin="round">
    <Market />
  </g>
);
