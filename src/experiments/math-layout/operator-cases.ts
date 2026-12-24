import type { Notation as N, Specimen } from "./cases.ts";
import { integralFraction, type LargeOperator, type Operator } from "./operators.ts";

const row = (...items: N[]): N => ({ row: items });
const frac = (numerator: N, denominator: N): N => ({ numerator, denominator });
const thin: N = { space: "thin" };
const sub = (base: string, sub: string): N => ({ base, sub });
const sign = (operator: Operator, lower?: N, upper?: N): LargeOperator =>
  ({ operator, ...(lower ? { lower } : {}), ...(upper ? { upper } : {}) });
const test = (id: string, title: string, question: string, notation: N): Specimen =>
  ({ id, title, question, notation });

const indexed = (operator: Operator, name: string, body: N) =>
  test(operator, name, "Compare the limit widths and switch to inline.", row(sign(operator, "i=1", "n"), body));

export const operatorCases: readonly Specimen[] = [
  test("integral", "One integral", "Compare the sign with x. Does the switch to inline preserve their proportions?",
    row(sign("int"), "x", thin, "dx")),
  test("remainder", "A near miss", "Does the sign frame the same fraction as in the moving example?",
    integralFraction("2x+2", "q")),
  test("finite", "Bounds on the side", "Compare the slant of the two attachment points.",
    row(sign("int", "0", "b"), {root:"1+x"}, thin, "dx")),
  test("unbounded", "Asymmetric bounds", "Look for the minus sign and the clearance above the body.",
    row(sign("int", "-∞", "∞"), {base:"e", sup:row("-", {base:"x",sup:"2"})}, thin, "dx")),
  test("double", "Two variables", "The second stroke needs room beside the lower limit.",
    row(sign("iint", "D"), "xy", thin, "dx", thin, "dy")),
  test("triple", "Three variables", "Compare the space between the last stroke and the x.",
    row(sign("iiint", "V"), "xyz", thin, "dV")),
  test("contour", "Closed contour", "Is the loop centered on the math axis?",
    row(sign("oint", "C"), frac("1", "z"), thin, "dz")),
  test("nested-bounds", "Moving boundary", "Which y has the outer bound? Compare neighboring signs.",
    row(sign("int", "0", "1"), sign("int", "0", "y"), "x", thin, "dx", thin, "dy")),
  test("stack", "Forced limits", "These bounds stay stacked even in inline style.",
    row({ ...sign("int", "a+b", "c"), limits:"stack" }, "f(x)", thin, "dx")),
  indexed("sum", "Sum", frac(sub("x","i"),"n")),
  indexed("prod", "Product", { parentheses: row("1+", sub("r","i")) }),
  indexed("bigcup", "Union", sub("A","i")),
  indexed("bigcap", "Intersection", sub("A","i")),
  indexed("bigoplus", "Direct sum", sub("V","i")),
  indexed("bigotimes", "Tensor product", sub("V","i")),
  indexed("bigvee", "Disjunction", sub("p","i")),
  indexed("bigwedge", "Conjunction", sub("p","i")),
  test("side", "Compact summation", "The indices remain beside the operator in both styles.",
    row({ ...sign("sum", "k=0", "n-1"), limits:"side" }, {base:"r",sup:"k"})),
  test("series", "Integral of a sum", "Name which bounds belong to which sign.",
    row(sign("int","0","1"), sign("sum","k=0","n"), {base:"x",sup:"k"}, thin, "dx")),
  test("quotient", "Integral in a fraction", "Check that the numerator uses a smaller sign.",
    frac(row(sign("int","a","b"),"f(t)",thin,"dt"),"b-a")),
  test("exponent", "Integral in a script", "Can you still read both limits inside the exponent?",
    {base:"e",sup:row(sign("int","0","t"),"r(s)",thin,"ds")}),
  test("wave", "Function spacing", "Compare the gaps between the signs, the name, its argument and the differential.",
    row(sign("int","0","π"), {fn:"sin"}, "x", thin, "dx"))
];
