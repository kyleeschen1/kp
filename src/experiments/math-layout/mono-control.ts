import {LayoutGap} from "./layout-values.ts";

// Only the two display fixtures. FontTools BoundsPen on the existing KP
// New Computer Modern Mono Regular subset, in its 1000 units per em.
// The y bounds come from the CFF outlines, the common advance from hmtx.
// Unknown characters must not borrow the other face's measurements.
const bounds: Readonly<Record<string, readonly [number,number]>> = {
  y:[-228,431], "=":[195,417], a:[-6,440], b:[-6,611], c:[-6,440],
  f:[0,617], u:[-6,431], "(":[-82,694], ")":[-82,694], "+":[81,531],
  d:[-6,611], z:[0,431], "1":[0,622]
};
export function monoMetrics(char:string,id:string) {
  const extent=bounds[char];
  if(!extent)throw new LayoutGap(id,"No measured mono glyph for "+char+".");
  const [low,high]=extent;
  return [-low/1000,high/1000,0,0,.525] as const;
}

const [low,high]=bounds["+"]!;
export const monoAxis=(low+high)/2000;
