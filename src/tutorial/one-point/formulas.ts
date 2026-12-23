import type { Expression, Part } from "../reading-cards/formula.ts";
import { crossing, rates } from "./model.ts";
import type { Beat } from "./score.ts";

const high: Part = ["early", String(rates.early)], low: Part = ["steady", String(rates.steady)];
const t: Part = ["unknown", "t"], r: Part = ["base", "r"], eq: Part = ["equals", "="], twice: Part = ["target", "2"];
const fraction = (top: Expression, bottom: Expression): Expression => ["\\dfrac{", ...top, "}{", ...bottom, "}"];
const numerator: Expression = [["open-a", "("], high, ["close-a", ")"], "^{", t, "}"];
const denominator: Expression = [["open-b", "("], low, ["close-b", ")"], "^{", ["time-b", "t"], "}"];
const logarithm: Expression = [t, eq, ["log", "\\log"], "_{", r, "}", twice];

export const formulas = {
  write: fraction([["start-a", "S"], ...numerator], [["start-b", "S"], ...denominator]),
  cancel: fraction(numerator, denominator),
  combine: [["left", "\\Big("], ...fraction([high], [low]), ["right", "\\Big)"], "^{", t, "}"],
  target: [r, "^{", t, "}", eq, twice],
  log: logarithm,
  crossing: [...logarithm, ["about", "\\approx"], ["result", crossing.toFixed(2)]]
} as const satisfies Record<string, Expression>;
export type Formula = keyof typeof formulas;
export function tex(beat: Beat) {
  if (!("math" in beat)) return "";
  return formulas[beat.id].map(p => typeof p === "string" ? p : p[1]).join("");
}
