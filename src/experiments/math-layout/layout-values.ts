// Playback needs rule thickness and repair diagnostics without a font table.
export const thickness = .04;

export class LayoutGap extends Error {
  readonly kind = "math-layout-gap";
  readonly path: string;
  constructor(path: string, reason: string) {
    super(reason);
    this.path = path;
  }
}
