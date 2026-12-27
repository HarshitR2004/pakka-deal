import { Passing, Row } from "./kit";
import { AutoSide, Bus, Car, Cycle, Metro, Motorbike } from "./traffic";

const Tapri = () => (
  <g transform="translate(-292 0)">
    <path d="M-62 306V206M62 306V206" stroke="#8a6a4c" strokeWidth="6" />
    <path d="M-76 208l14-28H62l14 28z" fill="#e8795c" />
    <path d="M-48 180l-8 28M-16 180l-4 28M16 180l4 28M48 180l8 28" stroke="#fff6dc" strokeWidth="8" />
    <rect x="-38" y="212" width="76" height="24" rx="4" fill="#fff6dc" />
    <text y="230" textAnchor="middle" fontSize="19" fill="#b5442e" className="font-sign">
      गरम चाय
    </text>
    <circle cx="26" cy="250" r="11" fill="#b5713f" />
    <path d="M10 278q0-18 16-18t16 18z" fill="#8fc574" />
    <path d="M-62 274H62v36H-62z" fill="#b98a5c" />
    <path d="M-42 274q-4-24 14-24t14 24zM-14 262l12-8" fill="#c9ccd8" stroke="#c9ccd8" strokeWidth="3" />
    <path d="M-34 244q-6-8 0-16M-24 244q-6-8 0-16" stroke="white" strokeWidth="3" className="animate-glow" />
  </g>
);

const Signal = () => (
  <g transform="translate(232 0)">
    <path d="M0 320V150" stroke="#6c6890" strokeWidth="7" />
    <rect x="-15" y="96" width="30" height="78" rx="9" fill="#54507a" />
    <circle cy="112" r="8" fill="#8d6a7a" />
    <circle cy="135" r="8" fill="#8d8560" />
    <circle cy="158" r="8" fill="#7fe08a" className="animate-glow" />
  </g>
);

/** A main road at rush hour, with the metro overhead and a tea stall on the footpath. */
export function CityRoad() {
  return (
    <>
      <Row step={260}>
        <path d="M0 310V150h70v-40h62v70h44v-48h60v178z" fill="#a9d6e2" />
        <path d="M16 170h12v16H16zM42 170h12v16H42zM86 130h12v16H86zM110 130h12v16h-12zM86 160h12v16H86zM190 152h12v16h-12zM214 152h12v16h-12zM190 182h12v16h-12z" fill="#d4eef4" />
      </Row>
      <Row step={347}>
        <path d="M150 172h44l-8 26h-28z" fill="#9fb0c4" />
        <rect x="158" y="190" width="28" height="122" fill="#b2c1d2" />
      </Row>
      <Passing y={150} seconds={15} ahead={4}>
        <Metro />
      </Passing>
      <rect x="-520" y="150" width="1040" height="24" fill="#c3cfdd" />
      <path d="M-520 150H520" stroke="#a5b4c8" strokeWidth="5" />
      <Row step={347}>
        <path d="M40 312v-60h9v60z" fill="#9a7a58" />
        <circle cx="44" cy="236" r="30" fill="#86bd74" />
        <circle cx="22" cy="250" r="20" fill="#75ad64" />
        <circle cx="66" cy="250" r="21" fill="#97ca84" />
      </Row>
      <rect x="-520" y="300" width="1040" height="12" fill="#dcd3c4" />
      <Tapri />
      <Signal />
      <rect x="-520" y="310" width="1040" height="250" fill="#8c86a8" />
      <path d="M-520 313H520" stroke="#fff6dc" strokeWidth="6" strokeDasharray="34 34" strokeLinecap="butt" />
      <path d="M-520 349H520" stroke="#f2ecd8" strokeWidth="5" strokeDasharray="44 36" strokeLinecap="butt" />
      <path d="M186 432h32l22 128h-46zM244 432h32l44 128h-46zM302 432h32l66 128h-46z" fill="#f2ecd8" />

      {/* India drives on the left, so the near lane goes left and the far lane right. */}
      <Passing y={340} seconds={13} ahead={2}>
        <Car fill="#6f9fd8" roof="#5b87bd" />
      </Passing>
      <Passing y={340} seconds={13} ahead={5}>
        <Motorbike shirt="#f3a63a" helmet="#4b4570" />
      </Passing>
      <Passing y={340} seconds={13} ahead={8.6}>
        <Bus />
      </Passing>
      <Passing y={340} seconds={13} ahead={11.6}>
        <Cycle />
      </Passing>
      <Passing y={382} seconds={11} ahead={1} back>
        <AutoSide />
      </Passing>
      <Passing y={382} seconds={11} ahead={3.4} back>
        <Motorbike shirt="#8fc574" helmet="#d8402c" />
      </Passing>
      <Passing y={382} seconds={11} ahead={6} back>
        <Car fill="#fff6dc" roof="#e8dcc0" />
      </Passing>
      <Passing y={382} seconds={11} ahead={8.4} back>
        <Car fill="#ee8fb0" roof="#d6769a" />
      </Passing>
    </>
  );
}
