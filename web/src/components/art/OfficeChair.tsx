/** Drawn behind a seated player, in the same space as PlayerFigure. */
export function OfficeChair() {
  return (
    <>
      <path d="M0 168v38M0 206l-44 20M0 206l44 20M0 206v24" strokeWidth="9" />
      {[-46, 0, 46].map((x) => (
        <circle key={x} cx={x} cy={x ? 229 : 232} r="7" className="fill-malai" />
      ))}
      <rect x="-62" y="32" width="124" height="112" rx="26" fill="#3b4aa0" />
      <rect x="-50" y="44" width="100" height="88" rx="18" strokeWidth="2" />
      <path d="M-66 144h132q8 0 8 10t-8 14H-66q-8-4-8-14t8-10z" fill="#3b4aa0" />
      <path d="M-74 152v-38M74 152v-38" strokeWidth="7" />
      <path d="M-84 112h20M64 112h20" strokeWidth="11" />
    </>
  );
}
