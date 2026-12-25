const SLATS = Array.from({ length: 13 }, (_, i) => 112 + i * 16);

/** Rolling shop shutter with hand-painted lettering. Drawn in the Stall's 400 x 400 space. */
export function Shutter({ label, className }: { label: string; className: string }) {
  return (
    <g>
      <rect x="25" y="70" width="350" height="256" className={className} />
      <path d={SLATS.map((y) => `M25 ${y}h350`).join("")} strokeWidth="1.5" opacity="0.55" />
      <text
        x="200"
        y="232"
        textAnchor="middle"
        fontSize="58"
        className="fill-haldi font-sign"
        strokeWidth="7"
        paintOrder="stroke"
      >
        {label}
      </text>
      <rect x="160" y="312" width="80" height="14" rx="4" className="fill-malai" />
      <path d="M190 306v-10a10 10 0 0 1 20 0v10" strokeWidth="5" />
      <rect x="182" y="302" width="36" height="28" rx="5" className="fill-haldi" />
      <path d="M200 312v8" strokeWidth="4" />
    </g>
  );
}
