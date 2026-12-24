import { createKpStructuredExpression, type KpStructuredSymbolNode } from "../../../semantic/structured-expression.ts";
import { bindKpStructuredExpressionRoles } from "../../../semantic/structured-expression-role-binding.ts";
import { kpDistributionRewriteRoleIds as role, kpDistributionRewriteRoleSpecs, verifyKpDistributionRewrite }
  from "../../../semantic/structured-expression-rewrite.ts";
import type { Notation } from "../cases.ts";
import { LayoutGap } from "../layout.ts";

const variable = (id: string, name: string): KpStructuredSymbolNode => ({ id, kind: "symbol", name });
const fraction = (id: string) => ({ id, kind: "quotient",
  numerator: variable(id + ".top","x"), denominator: variable(id + ".bottom","q") } as const);
const factor = fraction("original.factor");
const group = { id: "sum", kind: "sum", terms: [
  variable("original.addend","x"), variable("original.constant","c")
] } as const;
const source = { id: "original", kind: "product", factors: [factor,group] } as const;
const target = { id: "distributed", kind: "sum", terms: group.terms.map((term,i) => ({
  id: "term." + i, kind: "product", factors: [
    fraction("copy." + i), variable("addend." + i, term.name)
  ]
} as const)) } as const;

const letter = ({id,name}: KpStructuredSymbolNode) => ({ occurrence: id, glyph: name });
const quotient = (node: typeof factor) => ({
  numerator: letter(node.numerator), denominator: letter(node.denominator)
});
export const wholeBefore: Notation = { row: [
  quotient(factor), { occurrence: "open", glyph: "(" }, letter(group.terms[0]),
  { occurrence: "original.plus", glyph: "+" }, letter(group.terms[1]), { occurrence: "close", glyph: ")" }
] };
export const wholeAfter: Notation = { row: target.terms.flatMap(({factors: [copy,addend]}, index) =>
  [...index ? [{ occurrence: "distributed.plus", glyph: "+" }] : [], quotient(copy), letter(addend)]) };

const copies = target.terms.map(t => t.factors[0]);
const addends = target.terms.map(t => t.factors[1]);
export type Member = "numerator" | "bar" | "denominator" | "addend" | "constant" | "plus" | "group";
type Bundle = "first" | "second" | "context";
type Route = { from: string; to: string | null; member: Member; bundle: Bundle };

function routes(): Route[] {
  const result: Route[] = [];
  for (const [i,copy] of copies.entries()) {
    const bundle = i === 0 ? "first" : "second";
    result.push({ from: factor.numerator.id, to: copy.numerator.id, member: "numerator", bundle },
      { from: factor.id + ".bar", to: copy.id + ".bar", member: "bar", bundle },
      { from: factor.denominator.id, to: copy.denominator.id, member: "denominator", bundle });
  }
  return result.concat([
    { from: group.terms[0].id, to: addends[0]!.id, member: "addend", bundle: "context" },
    { from: group.terms[1].id, to: addends[1]!.id, member: "constant", bundle: "context" },
    { from: "original.plus", to: "distributed.plus", member: "plus", bundle: "context" },
    { from: "open", to: null, member: "group", bundle: "context" },
    { from: "close", to: null, member: "group", bundle: "context" }
  ]);
}

export const wholeBindings: readonly Route[] = routes();

export function verifyWhole(bindings = wholeBindings) {
  const verified = verifyKpDistributionRewrite(bindKpStructuredExpressionRoles({
    contractId: "layout.whole-quotient", roles: kpDistributionRewriteRoleSpecs,
    expressions: { source: createKpStructuredExpression({ root: source }),
      target: createKpStructuredExpression({ root: target }) },
    bindings: {
      [role.sourceRoot]: source.id, [role.commonFactor]: factor.id, [role.sourceGroupedSum]: group.id,
      [role.sourceAddends]: group.terms.map(t => t.id), [role.targetRoot]: target.id,
      [role.distributedTerms]: target.terms.map(t => t.id),
      [role.factorCopies]: copies.map(t => t.id), [role.distributedAddends]: addends.map(t => t.id)
    }
  }));
  if (!verified.ok) throw new LayoutGap(verified.diagnostics[0]!.path, verified.diagnostics[0]!.message);
  const fan = verified.verification.lineage.find(e => e.relation === "fan-out");
  if (!fan || fan.sourceSubtreeIds[0] !== factor.id || fan.targetSubtreeIds.length !== 2 ||
    copies.some((copy,i) => copy.id !== fan.targetSubtreeIds[i]))
    throw new LayoutGap(factor.id,"The checked quotient must have two ordered children in the target.");
  // The rule covers the quotient as a subtree. Its ink also needs a
  // bijection per branch, including the rule with no printed symbol.
  const unclaimed = routes();
  for (const binding of bindings) {
    const index = unclaimed.findIndex(edge => edge.from === binding.from && edge.to === binding.to &&
      edge.member === binding.member && edge.bundle === binding.bundle);
    if (index < 0) throw new LayoutGap(binding.from, "Mismatched child or duplicate claim.");
    unclaimed.splice(index, 1);
  }
  if (unclaimed.length) throw new LayoutGap(unclaimed[0]!.from, "Unclaimed material.");
  return { fan, bindings, condition: { denominator: factor.denominator, excluded: 0 } };
}
