import { makeFractionStep } from "../distribution.ts";
import { directEquation } from "../night/equation.ts";
import type { Formula } from "./meaning.ts";
import type { Written } from "./written.ts";
import {explicitSpaces} from "./spaces.ts";

function unavailable(node: Written, expected: string) {
  return { kind: "unavailable", at: node, expected } as const;
}

// Anatomy selects a candidate. Only the verified KP rule supplies fan-out.
// Explicit multiplication and alternative fences need separate ink bindings.
export function importedStep(formula: Formula) {
  const { written: w, value } = formula;
  const space=explicitSpaces(w)[0];
  if(space)return {kind:"unavailable",at:space,expected:"a distribution plan that binds the written thin space"} as const;
  if (value.kind !== "typed-equation" || w.kind !== "pair" || w.op !== "=")
    return unavailable(w, "a resolved scalar equation");
  const rhs = w.right;
  if (rhs.kind !== "pair" || rhs.op !== "+" || rhs.left.kind !== "fraction")
    return unavailable(rhs, "a fraction followed by the offset z");
  const num = rhs.left.numerator;
  if (num.kind !== "pair" || num.op !== "adjacent" || num.left.kind !== "name" ||
      num.right.kind !== "group" || num.right.fence !== "round")
    return unavailable(num, "a scalar beside a sum in round parentheses");
  const sum = num.right.body;
  if (sum.kind !== "pair" || sum.op !== "+" || sum.left.kind !== "name" || sum.right.kind !== "name" ||
      [num.left, sum.left, sum.right].some(item => item.name.length !== 1))
    return unavailable(sum, "two single-letter addends and a single-letter factor");
  const declaration = formula.symbols.find(s => s.written === num.left)?.declaration;
  if (declaration?.value.kind === "unary")
    return unavailable(num.left, "a scalar factor. Here " + num.left.name + " names a function applied to the entire sum");
  const step = makeFractionStep(num.left.name, sum.left.name, sum.right.name);
  const comparison = directEquation(step);
  // Strict comparison includes the outer equation and declared meaning of
  // every inserted value. Equal numeric samples never license an animation.
  const same = JSON.stringify(value.left.expression) === JSON.stringify(comparison.source.left.expression) &&
    JSON.stringify(value.right.expression) === JSON.stringify(comparison.source.right.expression);
  const den = rhs.left.denominator;
  if (w.left.kind !== "name" || w.left.name !== "y" || rhs.right.kind !== "name" || rhs.right.name !== "z" ||
      den.kind !== "pair" || den.op !== "+" || den.left.kind !== "name" || den.left.name !== "d" ||
      den.right.kind !== "number" || den.right.literal !== "1")
    return unavailable(w, "the unchanged outer equation with denominator d + 1 and offset z");
  if (!same) return unavailable(w, "each letter bound to the scalar of the same name in this lesson");
  const [factor, group] = step.source.factors;
  const spans = new Map<string, Written>([
    [factor.id, num.left], [group.id, sum], [group.terms[0].id, sum.left], [group.terms[1].id, sum.right]
  ]);
  const source = comparison.intent.sourceEntityIds[0]!;
  const span = spans.get(source);
  if (span?.kind !== "name") return unavailable(num, "one original factor with source positions");
  const descendants = comparison.intent.targetEntityIds.map(id => ({ id, source, span }));
  return { kind: "verified", step, comparison, descendants, spans, condition: { name: "d", excluded: -1 } } as const;
}
