import { distributed, numerator } from "./distribution.ts";
export { numerator };

import type { LargeOperator } from "./operators.ts";

// These are fixed notation specimens. Both TeX engines and the geometry
// experiment consume this tree, so display variants cannot drift apart.
export type LeftFence = "(" | "[" | "{" | "⌊" | "⌈" | "|" | "∥" | "⟨" | ".";
export type RightFence = ")" | "]" | "}" | "⌋" | "⌉" | "|" | "∥" | "⟩" | ".";
export type Notation =
  | string
  | { occurrence: string; glyph: string }
  | { part: string; instance?: string; notation: Notation }
  | { row: Notation[] }
  | { numerator: Notation; denominator: Notation }
  | { base: Notation; sup?: Notation; sub?: Notation }
  | { root: Notation; index?: Notation }
  | { phantom: Notation }
  | { parentheses: Notation }
  | { fenced: Notation; left: LeftFence; right: RightFence }
  | { sumFrom: Notation; to: Notation }
  | LargeOperator
  | { space: "thin" }
  | { upright:"d" }
  | { namedOperator:"lim"; lower:Notation }
  | { fn: "sin" | "cos" | "ln" | "det" | "arctan" | "exp" }
  | { matrix: Notation[][] };

const row = (...parts: Notation[]): Notation => ({ row: parts });
const frac = (numerator: Notation, denominator: Notation) => ({ numerator, denominator });
const square = (base: Notation): Notation => ({ base, sup: "2" });
const parens = (parentheses: Notation): Notation => ({ parentheses });

function fenceTex(value:LeftFence|RightFence){
  switch(value){
    case "{":case "}":return "\\"+value;
    case "⌊":return "\\lfloor ";
    case "⌋":return "\\rfloor ";
    case "⌈":return "\\lceil ";
    case "⌉":return "\\rceil ";
    case "⟨":return "\\langle ";
    case "⟩":return "\\rangle ";
    case "∥":return "\\Vert ";
    default:return value;
  }
}

export function tex(n: Notation): string {
  if (typeof n === "string") return n.replaceAll("∞", "\\infty ").replaceAll("π", "\\pi ")
    .replaceAll("σ", "\\sigma ").replaceAll("μ", "\\mu ").replaceAll("∂","\\partial ").replaceAll("→","\\to ").replaceAll("↦","\\mapsto ").replaceAll("⋅","\\cdot ").replaceAll("≈","\\approx ").replaceAll("⇒","\\Rightarrow ");
  if ("operator" in n) {
    const mode = n.limits === "stack" ? "\\limits" : n.limits === "side" ? "\\nolimits" : "";
    return "\\" + n.operator + mode + (n.lower ? "_{" + tex(n.lower) + "}" : "") +
      (n.upper ? "^{" + tex(n.upper) + "}" : "") + " ";
  }
  if ("space" in n) return "\\,";
  if ("upright" in n) return "\\mathrm{"+n.upright+"}";
  if ("namedOperator" in n) return "\\lim_{"+tex(n.lower)+"} ";
  if ("fn" in n) return "\\" + n.fn + " ";
  if ("part" in n) return tex(n.notation);
  if ("glyph" in n) return n.glyph;
  if ("row" in n) return n.row.map(tex).join("");
  if ("numerator" in n) return "\\frac{" + tex(n.numerator) + "}{" + tex(n.denominator) + "}";
  if ("base" in n) return tex(n.base) + (n.sub ? "_{" + tex(n.sub) + "}" : "") +
    (n.sup ? "^{" + tex(n.sup) + "}" : "");
  if ("root" in n) return "\\sqrt" + (n.index ? "[" + tex(n.index) + "]" : "") + "{" + tex(n.root) + "}";
  if ("phantom" in n) return "\\phantom{" + tex(n.phantom) + "}";
  if ("fenced" in n) return "\\left"+fenceTex(n.left)+tex(n.fenced)+"\\right"+fenceTex(n.right);
  if ("parentheses" in n) return "\\left(" + tex(n.parentheses) + "\\right)";
  if ("sumFrom" in n) return "\\sum_{" + tex(n.sumFrom) + "}^{" + tex(n.to) + "}";
  return "\\begin{bmatrix}" + n.matrix.map(r => r.map(tex).join(" & ")).join(" \\\\ ") + "\\end{bmatrix}";
}

export const slotExpression = (top: Notation) => row("y=", frac(top, "d+1"), "+z");
const growth = (rate: string) => row("S", { base: "(" + rate + ")", sup: "t" });

export type Specimen = {
  id: string;
  title: string;
  question: string;
  notation: Notation;
};

export const slotChecks: readonly Specimen[] = [
  {
    id: "hold", title: "Hold the space",
    question: "A phantom keeps the numerator’s dimensions. Compare the width with the original.",
    notation: slotExpression({ phantom: numerator })
  },
  {
    id: "release", title: "Release the space",
    question: "An empty numerator has no width. How far does the final term move?",
    notation: slotExpression("")
  },
  {
    id: "distributed", title: "After distribution",
    question: "How much did the bar change? Both forms require a nonzero denominator.",
    notation: slotExpression(distributed)
  }
];

export const cases: readonly Specimen[] = [
  {
    id: "slot", title: "Reserved space",
    question: "Does the bar span the wider term? Try lifting the numerator.",
    notation: slotExpression(numerator)
  },
  {
    id: "radical", title: "Indexed radical",
    question: "Check the join at the roof and the clearance under the 3.",
    notation: { root: frac(row(square("x"), "+1"), "y-1"), index: "3" }
  },
  {
    id: "scripts", title: "Slanted bases",
    question: "Compare the left edges of the upper and lower scripts on f.",
    notation: row({ base: "f", sub: "i", sup: "2" }, "+", { base: "x", sub: "j+1", sup: "n" })
  },
  {
    id: "fences", title: "Nested fractions",
    question: "Do the parentheses cover both extremes without dwarfing the fraction?",
    notation: square(parens(frac(row("1+", frac("a", "b")), row("1-", frac("c", "d")))))
  },
  {
    id: "minus", title: "Two kinds of minus",
    question: "Compare the gaps in front of x, between terms and inside the parentheses.",
    notation: "-x-y+(-z)"
  },
  {
    id: "sum", title: "Operator limits",
    question: "Switch to inline style. Where do the limits land?",
    notation: row({ sumFrom: "i=1", to: "n" }, frac({ base: "x", sub: "i" }, square("i")))
  },
  {
    id: "matrix", title: "Unequal cells",
    question: "Follow each row across the matrix. Does the fraction crowd the row below?",
    notation: { matrix: [["1", frac("a+b", "c")], [square("y"), "100"]] }
  },
  {
    id: "growth", title: "Repeated factors",
    question: "Compare both copies of S and the two exponents in the growth ratio.",
    notation: row("R=", frac(growth("1.03"), growth("1.02")))
  },
  {
    id: "nested", title: "Nested radicals",
    question: "Inspect the spacing between the roofs and the depth of each hook.",
    notation: { root: row("1+", { root: row("1+", { root: "x" }) }) }
  },
  {
    id: "tower", title: "Scripts within scripts",
    question: "Watch where the symbols stop shrinking. Can you still read the final index?",
    notation: row({ base: "x", sup: { base: "y", sup: "z" } }, "+",
      { base: "a", sub: { base: "i", sub: "j" } })
  },
  {
    id: "continued", title: "Continued fraction",
    question: "Compare the successive bars and the space left below the baseline.",
    notation: row("1+", frac("1", row("2+", frac("1", row("3+", frac("1", "x"))))))
  },
  {
    id: "stretch", title: "Beyond fixed sizes",
    question: "A third row forces the brackets beyond the prototype’s largest fixed glyph.",
    notation: { matrix: [["a", "b"], ["c", "d"], ["e", "f"]] }
  }
];
