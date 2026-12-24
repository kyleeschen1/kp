import { add, compileExpression, multiply, variable } from "../../../math/expression.ts";
import { fractionStep } from "../distribution.ts";
import { directEquation } from "./equation.ts";
import { revision } from "./factor-address.ts";
import { LayoutGap } from "../layout.ts";
import { tex } from "../cases.ts";

const [first,second] = fractionStep.target.terms;
const input = tex(fractionStep.numerator);
const product = (term: typeof first) => term!.factors.map(f => f.name).join("");
type Link = { revision:string; part:string };

// Only the printed prompt and an opaque return reference cross this
// boundary. Selecting the key separately prevents a linked view leaking it.
export function question() {
  return {
    text: input + " = " + product(first) + " + □",
    spoken:"a times the sum b plus c equals a times b plus a blank.",
    ref:{revision,part:second!.id}
  };
}

export function solution(ref: Link) {
  const equation = directEquation();
  const [left,right] = second!.factors;
  if (ref.revision !== revision || ref.part !== second!.id || left.id !== equation.intent.targetEntityIds[1])
    throw new LayoutGap(ref.part,"Return to the same revision and the second product of this step.");
  const source = equation.intent.sourceEntityIds[0]!;
  const original = compileExpression(equation.source.right.expression);
  const target = compileExpression(equation.target.right.expression);
  const shortcut = compileExpression(add(multiply(...first!.factors.map(f => variable(f.name))),variable(right.name)));
  function compare(a:number,b:number,c:number) {
    // Setting the outer division to one and offset to zero isolates the
    // exact numerator checked in the equation, with no new rewrite.
    const scope = {a,b,c,d:0,z:0};
    return {a,b,c, grouped:original(scope), expanded:target(scope), shortcut:shortcut(scope)};
  }
  return {
    answer:product(second), rule:input + " = " + tex(fractionStep.distributed),
    assessment:"The second addend needs the common multiplier. Trace both factors of the missing product.",
    trace:[{from:source,to:left.id},{from:fractionStep.source.factors[1].terms[1].id,to:right.id}],
    source: {revision,occurrence:source,destination:left.id,href:"?view=ask-here&at=1000"},
    proposal:product(first) + "+" + right.name, compare, coincidence:compare(1,3,4), witness:compare(2,3,4)
  };
}
