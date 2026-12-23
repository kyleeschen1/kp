import { renderCardFormula, line, type Part, type Formula, type Expression } from "../reading-cards/formula.ts";
export { line, type Part, type Formula, type Expression };
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { rateAt, score, type WatchFrame } from "./score.ts";

const delta: Expression = [["distance", "\\Delta D"], ["is", "="]];
const plus: Part = ["join", "+"];
const incoming: Part = ["in", "\\text{in}"];
const outgoing: Part = ["out", "\\text{out}"];
const subtract: Part = ["subtract", "-"];
const commonNew: Part = ["new-common", "C"];
const commonOld: Part = ["old-common", "C"];
const bound: Expression = [["start", "t"], ["offset", "-"], ["duration", String(score.width)]];
const end: Part = ["end", "t"];
const left: Expression = [["window", "D"], ["at", "(t)"], ["is", "="]];
const prime = "^{\\prime}";
const pair = (name: "F" | "v", differentiate = false): Expression => {
  const symbol = (side: "now" | "then"): Expression => differentiate
    ? [[`${side}-function`, name], [`${side}-prime`, prime]]
    : [[`${side}-function`, name]];
  return [
    ...symbol("now"), ["right-open", "("], end, ["right-close", ")"], subtract,
    ...symbol("then"), ["left-open", "("], ...bound, ["left-close", ")"]
  ];
};

const labels: Formula = [
  { at: "out", parts: [outgoing] }, { at: "common", parts: [["common", "C"]] },
  { at: "in", parts: [incoming] }
];
const grouped = line(...delta, ["open-new", "("], commonNew, plus, incoming, ["close-new", ")"],
  subtract, ["open-old", "("], outgoing, ["join-old", "+"], commonOld, ["close-old", ")"]);
const expanded = line(...delta, commonNew, plus, incoming, subtract, outgoing, ["take-common", "-"], commonOld);
const difference = line(...delta, incoming, subtract, outgoing);
// Both bounds are inspection targets. Keep their text-size ink as they
// travel from the integral to the two evaluations, including on phones.
const integral = line(...left, "\\int_{\\textstyle ", ...bound, "}^{\\textstyle ", end, "}", ["speed", "v(s)\\,ds"]);
const totals = line(...left, ...pair("F"));
const rate: Expression = [["window", "D"], ["prime", prime], ["at", "(t)"], ["is", "="]];
const differentiated = line(...rate, ...pair("F", true));
const rates = line(...rate, ...pair("v"));

const variable: Part = ["x", "x"];
const total: Expression = [["f", "F"], ["open", "("], variable, ["close", ")"]];
const added: Expression = [["next", "F(x+"], ["extra", "h"], ["next-close", ")"], ["less", "-"], ...total];
const equals: Part = ["is", "="];
const gain: Part = ["gain", "\\Delta F"];
const width: Part = ["h", "h"];
const accumulation = line(...total, equals, "\\int_{", ["zero", "0"], "}^{\\textstyle ", ["top", "x"], "}", ["past", "v(s)\\,ds"]);
const change = line(gain, equals, ...added);
const dimension: Formula = [...change, { at: "width", parts: [width] }];
const ratio = (...parts: Part[]): Expression => ["\\frac{", ...parts, "}{", width, "}"];
const height = line(...ratio(gain), ["height-is", "="], ["average", "\\text{average speed}"]);
const quotient = line(...ratio(...added));
const speed: Expression = [equals, ["v", "v("], ["point", "x"], ["at-close", ")"]];
const limiting = line(["limit", "\\lim_{h\\to 0}"], ...ratio(...added.map(part =>
  part === variable ? ["limit-x", "x"] as const : part)), ...speed);
const derivative = line(["f", "F"], ["prime", "^{\\prime}"], ["open", "("], ["limit-x", "x"], ["close", ")"], ...speed);

function withDuration(formula: Formula, seconds: number): Formula {
  return formula.map(expression => ({ ...expression,
    parts: expression.parts.map(part => typeof part !== "string" && part[0] === "duration"
      ? ["duration", String(seconds)] : part)
  }));
}

const pace: Expression = [["steady-pace", "3"], "\\,", "\\frac{", ["metres", "\\mathrm{m}"],
  "}{", ["per-second", "\\mathrm{s}"], "}"];
const elapsed: Expression = [["elapsed", "2"], "\\,", ["unit-second", "\\mathrm{s}"]];
const sides: Formula = [{ at: "pace", parts: pace }, { at: "elapsed", parts: elapsed }];
const product = line(...pace, ["times", "\\times"], ...elapsed, ["is", "="], ["travelled", "6\\,\\mathrm{m}"]);

export const transitions = {
  measure: [sides, product],
  add: [accumulation, change],
  divide: [dimension, height],
  write: [height, quotient],
  approach: [quotient, limiting],
  recover: [limiting, derivative],
  gather: [labels, grouped],
  distribute: [grouped, expanded],
  cancel: [expanded, difference],
  bounds: [integral, totals],
  primes: [totals, differentiated],
  rates: [differentiated, rates],
  transfer: [withDuration(differentiated, score.transfer.width), withDuration(rates, score.transfer.width)]
} satisfies Record<string, readonly [Formula, Formula]>;

export type NotationStep = keyof typeof transitions;
export function notationMoment({ id, p }: WatchFrame): [NotationStep, number] | undefined {
  switch (id) {
    case "setting": return p === 1 ? ["transfer", 1] : undefined;
    case "explain": return ["transfer", 1];
    case "total": return ["add", 0];
    case "increment": return ["add", p];
    case "zoom": return p === 1 ? ["divide", 0] : ["add", 1];
    case "level": return ["divide", 0];
    case "divide": return ["divide", p];
    case "quotient": return ["write", p];
    case "secant": case "narrow": return ["write", 1];
    case "limit": return ["approach", p];
    case "derivative": return ["recover", p];
    case "shared": return ["gather", 0];
    case "collect": return ["gather", p];
    case "subtract": return ["distribute", p];
    case "cancel": return ["cancel", p];
    case "ten": case "five": return ["cancel", 1];
    case "return": return ["bounds", 0];
    case "endpoints": return ["bounds", p];
    case "minus": {
      const { part, fraction } = rateAt(p);
      return [part, fraction];
    }
    case "predict": case "turn": case "rise": return ["rates", 1];
    default: return undefined;
  }
}

export function putFormula(root: HTMLElement, formula: Formula) {
  renderCardFormula(root, formula, "watch", RunningWatchGap);
}
