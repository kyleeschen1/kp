import { constant, variable, type MathExpression } from "../../../math/expression.ts";
import { LatexParseError } from "../../../math/latex-parser.ts";
import { LatexTokenError } from "../../../math/latex-tokenizer.ts";
import { createKpScalarExpression, createKpScalarParameter, createKpTypedEquation, createKpTypedMatrixFromRows,
  type KpMathProvenance, type KpScalarValue, type KpTypedFunction, type KpTypedMatrix } from "../../../math/typed-semantic-math.ts";
import { energyTerms,energyExpression } from "../course/energy.ts";
import { occurrences,operations } from "./projection.ts";
import { readWritten, type Span, type Written } from "./written.ts";

export type Declaration = {
  role: string;
  value: KpScalarValue | KpTypedMatrix | KpTypedFunction | { kind: "unary"; name: "sin" | "cos" };
};
export type Vocabulary = ReadonlyMap<string, Declaration>;
export const lesson: Vocabulary = new Map([
  ["y", "output"], ["a", "factor"], ["b", "horizontal variable"], ["c", "shift"],
  ["d", "denominator parameter"], ["z", "offset"], ["S", "starting value"]
].map(([name, role]) => [name!, { role: role!, value: createKpScalarParameter({ name: name!, id: "fraction." + name }) }]));

function origin(node: Span): KpMathProvenance {
  return { kind: "parsed", sourceId: "lab.input", startOffset: node.start, endOffset: node.end };
}

class Missing extends Error {
  readonly node: Written;
  constructor(node: Written, message: string) {
    super(message);
    this.node = node;
  }
}

function applicationHead(w: Written): Written | undefined {
  if (w.kind === "group" && w.fence !== "braces") return w;
  if (w.kind === "script") return applicationHead(w.base);
  return undefined;
}

function scalar(w: Written, names: Vocabulary): MathExpression {
  const lower = (node: Written) => scalar(node, names);
  switch (w.kind) {
    case "name": {
      const ref = names.get(w.name);
      if (!ref) return variable(w.name);
      if (ref.value.kind === "typed-matrix") throw new Missing(w,"Matrix retained with its shape.");
      if (ref.value.kind === "typed-function") throw new Missing(w,"Declared function retained symbolically.");
      if (ref.value.kind === "unary") throw new Missing(w, "Supply the function argument.");
      return ref.value.expression;
    }
    case "macro":{
      const term=energyTerms[w.name];
      const role=(n:typeof w.factor,parameter:typeof term.factor|typeof term.squared)=>{
        if(names.get(n.name)?.value!==parameter)
          throw new Missing(n,"Supply the quantity "+parameter.id+".");
        return parameter.expression;
      };
      return energyExpression(role(w.factor,term.factor),role(w.squared,term.squared));
    }
    case "symbol": throw new Missing(w,"A symbolic constant or differential needs a containing operation.");
    case "integral": case "derivative": case "limit":
      throw new Missing(w,"This calculus operation is retained symbolically.");
    case "number": return constant(Number(w.literal));
    case "group": return lower(w.body);
    case "negate": return { kind: "negate", value: lower(w.body) };
    case "call":
      if (w.name === "det") throw new Missing(w,"A determinant needs a square matrix.");
      if (w.name === "ln") throw new Missing(w, "Natural logarithms are symbolic here.");
      return { kind: w.name, value: lower(w.argument) };
    case "pair": {
      if (w.op === "adjacent" && w.left.kind === "name" && applicationHead(w.right)) {
        const def = names.get(w.left.name);
        if (!def) throw new Missing(w.left, "Declare this name as a scalar factor or a function.");
        if (def.value.kind === "unary") {
          const arg=w.right.kind==="script"?w.right.base:w.right;
          const value:MathExpression={kind:def.value.name,value:lower(arg)};
          if(w.right.kind!=="script")return value;
          if(w.right.sub||w.right.sup?.kind!=="number")throw new Missing(w.right,"Supply a numeric power of this function.");
          return {kind:"power",base:value,exponent:Number(w.right.sup.literal)};
        }
      }
      const a = lower(w.left), b = lower(w.right);
      switch (w.op) {
        case "+": return { kind: "add", terms: [a,b] };
        case "-": return { kind: "add", terms: [a, { kind: "negate", value: b }] };
        case "adjacent": case "*": return { kind: "multiply", factors: [a,b] };
        case "/": return { kind: "divide", numerator: a, denominator: b };
        case "=": throw new Missing(w, "An equation is not a scalar.");
      }
    }
    // Keep unsimplified division even when the numerator is zero. A
    // simplified constant would silently broaden the domain of the input.
    case "fraction": return { kind: "divide", numerator: lower(w.numerator), denominator: lower(w.denominator) };
    case "root":
      if (w.index && (w.index.kind !== "number" || Number(w.index.literal) !== 2))
        throw new Missing(w.index, "Indexed root retained. Only square roots have scalar evaluation here.");
      return { kind: "power", base: lower(w.body), exponent: .5 };
    case "script":
      if (w.sub) throw new Missing(w.sub, "Declare whether this subscript names an element or labels a variable.");
      if (w.sup?.kind !== "number") throw new Missing(w, "A symbolic power is outside numeric evaluation.");
      return { kind: "power", base: lower(w.base), exponent: Number(w.sup.literal) };
    case "sum": throw new Missing(w, "Index bound in the summand. Supply bounds and entry values to compute a sum.");
    case "matrix": throw new Missing(w, "A matrix is not a scalar.");
    case "empty": case "phantom": throw new Missing(w, "A layout slot supplies no mathematical value.");
  }
}

export function interpret(root: Written, names: Vocabulary) {
  const entry = (w: Written) => createKpScalarExpression({
    id: "lab.input." + w.start, expression: scalar(w, names), provenance: origin(w)
  });
  try {
    if(root.kind==="integral"||root.kind==="limit"||root.kind==="derivative")return root;
    const id = "lab.input", provenance = origin(root);
    if (root.kind === "pair" && root.op === "=")
      return createKpTypedEquation({ id, provenance, left: entry(root.left), right: entry(root.right) });
    if (root.kind === "matrix")
      return createKpTypedMatrixFromRows({ id, provenance, rows: root.rows.map(row => row.map(entry)) });
    return entry(root);
  } catch (error) {
    if (!(error instanceof Missing)) throw error;
    return { kind: "symbolic", at: error.node, reason: error.message } as const;
  }
}

export function readFormula(source: string, names: Vocabulary = lesson) {
  try {
    const written = readWritten(source, new Set(names.keys()));
    const symbols = occurrences(written).map(item => ({
      ...item, declaration: item.role === "free" ? names.get(item.written.name) : undefined
    }));
    return { kind: "read", source, written, symbols, operations:operations(written), value: interpret(written, names) } as const;
  } catch (error) {
    if (!(error instanceof LatexParseError || error instanceof LatexTokenError)) throw error;
    return { kind: "repair", source, offset: error.offset, message: error.message,
      expected: error instanceof LatexParseError ? error.expected : "a supported token" } as const;
  }
}

export type Formula = Extract<ReturnType<typeof readFormula>, { kind: "read" }>;
