import { GOODS, type ShopId } from "../Goods";
import type { PlaceProps } from "../Stall";
import { Sign } from "./Sign";

const PAINT: Record<ShopId, { wall: string; awning: string }> = {
  sabzi: { wall: "fill-mor", awning: "fill-rani" },
  jacket: { wall: "fill-rani", awning: "fill-mor" },
  mobile: { wall: "fill-sindoor", awning: "fill-neel" },
};

const STRIPES = Array.from({ length: 10 }, (_, i) => i);
const PETALS = Array.from({ length: 13 }, (_, i) => 32 + i * 28);

/** A market stall with a striped awning. */
export function Shop({ shop, sign, stars, children }: PlaceProps & { shop: ShopId }) {
  const paint = PAINT[shop];
  const goods = GOODS[shop];
  return (
    <>
      <rect x="20" y="70" width="360" height="250" className={paint.wall} />
      {goods.wall}
      {children}
      <path d="M20 60v333M380 60v333" strokeWidth="9" />
      <rect x="8" y="314" width="384" height="84" className={paint.awning} />
      <rect x="8" y="314" width="384" height="12" className="fill-haldi" />
      {PETALS.map((x) => (
        <path key={x} d={`M${x - 14} 398q0-18 14-22q14 4 14 22z`} className="fill-haldi" strokeWidth="2" />
      ))}
      {goods.counter}
      {STRIPES.map((i) => (
        <path
          key={i}
          d={`M${24 + i * 35.2} 52h35.2L${40 * (i + 1)} 106a20 16 0 0 1-40 0z`}
          className={i % 2 ? "fill-malai" : paint.awning}
        />
      ))}
      <Sign stars={stars} seller={shop}>{sign}</Sign>
    </>
  );
}
