import { add, compileExpression, constant, divide, multiply, variable } from "../../../math/expression.ts";
import { createKpScalarExpression, createKpScalarParameter, createKpTypedEquation } from "../../../math/typed-semantic-math.ts";
import { validateKpCrossViewCorrespondenceMap, type KpCrossViewCorrespondenceMap }
  from "../../../tutorial/cross-view-correspondence.ts";
import { fractionStep, verifyNumerator } from "../distribution.ts";
import { LayoutGap } from "../layout.ts";

export const sampleInputs = [-1, 0, 2] as const;
export type Input = typeof sampleInputs[number];
export type Settings = { a: 0 | 4; c: number; d: -1 | 1; z: -2 };
export const initial: Settings = { a: 4, c: 3, d: 1, z: -2 };

export function sampleLinks(): KpCrossViewCorrespondenceMap {
  const identities = sampleInputs.map(b => ({
    id: "sample." + b, meaning: "Value at b = " + b,
    memberIds: ["plot." + b, "row." + b] as const
  }));
  const map: KpCrossViewCorrespondenceMap = {
    id: "fraction.input",
    identities,
    members: identities.flatMap(item => item.memberIds.map((id, index) => ({
      id, viewId: index ? "table" : "graph", selectorId: item.id, role: index ? "row" : "point"
    }))),
    correspondences: identities.map(({ id, memberIds: [sourceMemberId, targetMemberId], meaning }) => ({
      id: "link." + id, sourceMemberId, targetMemberId, reversible: true,
      kind: "representation-to-representation", summary: meaning
    }))
  };
  const issue = validateKpCrossViewCorrespondenceMap(map)[0];
  if (issue) throw new LayoutGap(issue.path, issue.message);
  return map;
}

// The outer function is fixed across the rewrite. Bind the numerator from
// the same operands whose fan-out and target order the motion verifies.
export function directEquation(step = fractionStep) {
  const { source, target } = step;
  const { intent } = verifyNumerator(step.bindings, step);
  const [factor, group] = source.factors;
  const y = createKpScalarParameter({ id: "fraction.y", name: "y" });
  const denominator = add(variable("d"), constant(1));
  const bind = (id: string, top: ReturnType<typeof variable>) => createKpTypedEquation({
    id, left: y, right: createKpScalarExpression({
      id: id + ".right", expression: add(divide(top, denominator), variable("z"))
    })
  });
  return {
    source: bind("fraction.source", multiply(variable(factor.name), add(...group.terms.map(t => variable(t.name))))),
    target: bind("fraction.target", add(...target.terms.map(p => multiply(...p.factors.map(f => variable(f.name)))))),
    denominator, intent
  };
}

const step = directEquation();
const original = compileExpression(step.source.right.expression);
const distributed = compileExpression(step.target.right.expression);
const denominator = compileExpression(step.denominator);

export function readings(settings: Settings) {
  const { c } = settings;
  if (!Number.isFinite(c) || c < 3 || c > 5) throw new LayoutGap("c", "Choose 3 ≤ c ≤ 5 for this comparison.");
  if (denominator(settings) === 0) return { kind: "undefined", reason: "d + 1 = 0. Division by zero leaves no line or values." } as const;
  const evaluate = (b: number) => original({ ...settings, b });
  const intercept = evaluate(0);
  const rows = sampleInputs.map(b => ({
    b, y: evaluate(b), expanded: distributed({ ...settings, b }),
    change: evaluate(b) - original({ ...settings, b, c: initial.c })
  }));
  return { kind: "line", rows, slope: evaluate(1) - intercept, intercept, evaluate } as const;
}
