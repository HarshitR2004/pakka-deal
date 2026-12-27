/** An arm or a leg: a thick line with an outline. */
export function Limb({ d, fill, width = 19 }: { d: string; fill: string; width?: number }) {
  return (
    <>
      <path d={d} fill="none" strokeWidth={width + 6} />
      <path d={d} fill="none" strokeWidth={width} style={{ stroke: fill }} />
    </>
  );
}
