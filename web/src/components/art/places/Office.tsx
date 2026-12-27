import type { PlaceProps } from "../Stall";
import { Sign } from "./Sign";

/** The HR manager's glass cabin, with a desk where the shops have a counter. */
export function Office({ sign, stars, children }: PlaceProps) {
  return (
    <>
      <rect x="14" y="58" width="372" height="262" fill="#d3ece6" />
      <rect x="34" y="92" width="112" height="128" fill="#9ed3ea" />
      <path d="M34 220v-44h22v-26h26v38h20v-52h24v30h20v54z" fill="#5d86c2" strokeWidth="2" />
      <path d="M62 160h12M62 172h12M108 148h10M108 160h10M108 172h10" className="stroke-malai" strokeWidth="3" />
      <path d="M34 102h112M34 112h112M34 122h112M90 122v98" strokeWidth="2" />
      <rect x="34" y="92" width="112" height="128" strokeWidth="5" />
      <rect x="258" y="82" width="112" height="34" rx="6" fill="white" />
      <path d="M268 104h92M268 109h92" strokeWidth="2" />
      <circle cx="358" cy="92" r="2.5" className="fill-mehndi" stroke="none" />
      <circle cx="286" cy="164" r="25" className="fill-malai" />
      <path d="M286 149v15l10 7" />
      <rect x="322" y="138" width="46" height="58" rx="3" className="fill-malai" />
      <path d="M331 152h28M331 163h28M331 174h16" strokeWidth="2.5" />
      <circle cx="356" cy="182" r="5" className="fill-haldi" strokeWidth="2" />
      <path d="M124 320V96q0-8 8-8h136q8 0 8 8" stroke="none" />
      {children}
      <path d="M14 58v262M386 58v262" strokeWidth="9" />

      <rect x="28" y="326" width="344" height="72" fill="#a86a35" />
      <path d="M48 340h54v44H48zM298 340h54v44h-54z" strokeWidth="2.5" />
      <path d="M68 352h14M318 352h14" className="stroke-haldi" strokeWidth="5" />
      <rect x="4" y="310" width="392" height="18" rx="4" fill="#c98a3a" />
      <path d="M40 310l8-46h76l8 46z" className="fill-malai" />
      <circle cx="86" cy="288" r="6" className="fill-haldi" />
      <path d="M300 280h34v30h-34zM334 287q14-1 14 8t-14 8" className="fill-sindoor" />
      <path d="M310 272q-5-6 0-12M324 272q-5-6 0-12" strokeWidth="2.5" />
      <Sign stars={stars} seller="hr">{sign}</Sign>
    </>
  );
}
