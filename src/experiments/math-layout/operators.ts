import type { Notation } from "./cases.ts";

export const operators = {
  int: "∫", iint: "∬", iiint: "∭", oint: "∮", prod: "∏", sum: "∑",
  bigcup: "⋃", bigcap: "⋂", bigoplus: "⨁", bigotimes: "⨂", bigvee: "⋁", bigwedge: "⋀"
} as const;
export type Operator = keyof typeof operators;
export type LargeOperator = {
  operator: Operator; lower?: Notation; upper?: Notation; limits?: "stack" | "side";
};

// The JS font table repeats the single integral advance for both composites.
// Use the actual hmtx advance in the matching bundled Size1 and Size2 fonts.
// Vertical metrics and italic correction continue to come from the same face.
export function integralAdvance(op: Operator, display: boolean, normal: number) {
  if (op === "iint") return display ? 1.084 : .819;
  if (op === "iiint") return display ? 1.592 : 1.166;
  return normal;
}
export function integralFraction(numerator: Notation, denominator: Notation): Notation {
  return { row: [{ operator:"int" }, { numerator, denominator }, { space:"thin" }, "dx"] };
}

export function integral(op: Operator) {
  return op === "int" || op === "iint" || op === "iiint" || op === "oint";
}
