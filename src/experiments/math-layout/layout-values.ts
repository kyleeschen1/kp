// Playback needs rule thickness and repair diagnostics without a font table.
export const thickness = .04;
export type OpticalScale = "standard" | "nested" | "bounded";
export function opticalSize(base:number, optics:OpticalScale, depth:number, minimum:number){
  if(optics==="standard")return base;
  const reduction=.94**depth;
  return optics==="nested"?base*reduction:Math.max(minimum,base*Math.max(.9,reduction));
}

export class LayoutGap extends Error {
  readonly kind = "math-layout-gap";
  readonly path: string;
  constructor(path: string, reason: string) {
    super(reason);
    this.path = path;
  }
}
