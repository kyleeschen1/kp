import type { KpAnimationSalienceIntent } from "../../animation/salience-plan.ts";
import { createKpStructuredExpression, type KpStructuredSymbolNode } from "../../semantic/structured-expression.ts";
import { bindKpStructuredExpressionRoles, type KpStructuredExpressionRoleBindings } from "../../semantic/structured-expression-role-binding.ts";
import { kpDistributionRewriteRoleIds as roles, kpDistributionRewriteRoleSpecs,
  verifyKpDistributionRewrite } from "../../semantic/structured-expression-rewrite.ts";
import { LayoutGap } from "./layout.ts";

// The two products get distinct occurrences even though both factors
// denote the same symbol. The unchanged fraction belongs to slotExpression.
const symbol = (id: string, name: string): KpStructuredSymbolNode => ({ id, kind: "symbol", name });
const factor = symbol("source.factor.a", "a");
const group = { id: "source.group", kind: "sum",
  terms: [symbol("source.addend.b", "b"), symbol("source.addend.c", "c")] } as const;
const source = { id: "source.root", kind: "product", factors: [factor, group] } as const;
const products = group.terms.map((term, i) => ({
  id: "target.term." + i, kind: "product",
  factors: [symbol("target.factor.a." + i, factor.name), symbol("target.addend." + i, term.name)]
} as const));
const target = { id: "target.root", kind: "sum", terms: products } as const;

// Numerical readings and the compositor consume the same checked operands.
export const fractionStep = { source, target } as const;

export const numeratorBindings = {
  [roles.sourceRoot]: source.id, [roles.commonFactor]: factor.id,
  [roles.sourceGroupedSum]: group.id, [roles.sourceAddends]: group.terms.map(t => t.id),
  [roles.targetRoot]: target.id, [roles.distributedTerms]: products.map(p => p.id),
  [roles.factorCopies]: products.map(p => p.factors[0].id),
  [roles.distributedAddends]: products.map(p => p.factors[1].id)
};

// Punctuation is presentation of the two sums. These bindings keep the
// inner plus distinct from the pluses in the denominator and after the bar.
const token = (occurrence: string, glyph: string) => ({ occurrence, glyph });
const letter = (node: KpStructuredSymbolNode) => token(node.id, node.name);
const open = token(group.id + ".open", "("), close = token(group.id + ".close", ")");
const before = token(group.id + ".plus", "+"), after = token(target.id + ".plus", "+");
export const numerator = { row: [letter(factor), open, letter(group.terms[0]), before, letter(group.terms[1]), close] };
export const distributed = { row: target.terms.flatMap((term, i) =>
  [...(i ? [after] : []), ...term.factors.map(letter)]) };

export function verifyNumerator(bindings: KpStructuredExpressionRoleBindings = numeratorBindings) {
  try {
    const result = verifyKpDistributionRewrite(bindKpStructuredExpressionRoles({
      contractId: "math-layout.numerator", roles: kpDistributionRewriteRoleSpecs, bindings,
      expressions: { source: createKpStructuredExpression({ root: source }),
        target: createKpStructuredExpression({ root: target }) }
    }));
    if (!result.ok) {
      const issue = result.diagnostics[0]!;
      throw new LayoutGap(issue.path, issue.message);
    }
    const edges = result.verification.lineage;
    const split = edges.find(edge => edge.relation === "fan-out");
    if (!split || split.sourceSubtreeIds.length !== 1 || split.targetSubtreeIds.length !== 2)
      throw new LayoutGap(source.id, "Expected one common factor with two descendants.");
    const targets = new Map(edges.map(edge => [edge.sourceSubtreeIds[0]!, edge.targetSubtreeIds]));
    targets.set(before.occurrence, [after.occurrence]);
    targets.set(open.occurrence, []);
    targets.set(close.occurrence, []);
    const intent = { id: "slot.follow-factor", kind: "transmit",
      sourceEntityIds: split.sourceSubtreeIds, targetEntityIds: split.targetSubtreeIds,
      summary: "Follow the common factor into both products." } satisfies KpAnimationSalienceIntent;
    return { targets, intent };
  } catch (error) {
    if (error instanceof LayoutGap) throw error;
    throw new LayoutGap(source.id, error instanceof Error ? error.message : String(error));
  }
}
