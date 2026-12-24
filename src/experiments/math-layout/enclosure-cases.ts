import type { Notation as N, Specimen } from "./cases.ts";

const row = (...items: N[]): N => ({ row:items });
const f = (numerator: N, denominator: N): N => ({ numerator, denominator });
const sq = (base: N): N => ({ base, sup:"2" });
const par = (parentheses: N): N => ({ parentheses });
const r = (root: N): N => ({ root });
const sub = (base: string, sub: N): N => ({ base, sub });
const dx = [{space:"thin"}, "dx"] satisfies N[];
const test = (id: string, title: string, question: string, notation: N): Specimen =>
  ({ id, title, question, notation });
const xi = sub("x","i");
const sum: N = {operator:"sum",lower:"i=1",upper:"n"};
const center = par("x-μ");

export const enclosureCases: readonly Specimen[] = [
  test("inside", "The same x", "Compare each x with the unwrapped letter on the left.",
    row("x+", par("x"), "+", r("x"))),
  test("argument", "A function call", "Where do the letters change size? Would you keep the argument full size?",
    row("x", "+", {fn:"sin"}, par("x+1"))),
  test("root-power", "Root and exponent", "Compare the 2 above x with the second 2.",
    row(sq("x"), "+", r(row("1+",sq("x"))))),
  test("index", "Index and subscript", "The cube root index sits outside. What happens to i?",
    row(xi, "+", {root:row("1+",xi),index:"3"})),
  test("twin", "A nested sum", "Does the center stay legible across several levels?",
    row("x+", par(row("x+",par(row("x+",par("x"))))))),
  test("deep", "Depth and script", "Inspect the j inside the innermost parentheses.",
    row(sub("x",sub("i","j")), "+", par(r(par(sub("x",sub("i","j"))))))),
  test("root-chain", "Three roofs", "Compare the x and the gap between the hooks.",
    row("x+",r(row("1+",r(row("1+",r("x"))))))),
  test("outside", "A power outside", "The exponent belongs to the whole group.",
    row(sq(par(f("x+1","x-1"))), "+",sq("x"))),
  test("wide", "Unequal fractions", "Are the plus signs still easy to locate?",
    par(f(row("1+",f("a","b")),row("1-",f("c","d"))))),
  test("inside-matrix", "A small matrix", "Check baseline alignment in the second row.",
    {matrix:[[par("a+b"), "x"], [r("y"), sub("A","i")]]}),
  test("overlap", "Enclosed product", "The parentheses and the radical share the same baseline.",
    row("y=",par(row("x+", r(row(sq("x"),"+1")))))),
  test("function", "Nested functions", "Read each function name and identify its argument.",
    row({fn:"ln"},par(row("1+",{fn:"cos"},par("t"))))),
  test("moving-bound", "The area function", "Find the argument under the root. Inspect the endpoint and the variable.",
    row("F(b)=", {operator:"int",lower:"0",upper:"b"}, r(row("1+",sq(par("t-1")))), {space:"thin"}, "dt")),
  test("bell", "A normal density", "Does the tail of the exponent fit? Scroll the formula to compare the differential.",
    row({operator:"int",lower:"-∞",upper:"∞"},f("1",r(row("2π",sq("σ")))),
      {base:"e",sup:row("-",f(sq(center),row("2",sq("σ"))))}, ...dx)),
  test("deviations", "Squared deviations", "Compare the mean with the indexed x and the root.",
    row(r(row(f("1","n"), sum, sq(par(row(xi,"-μ"))))))),
  test("spread", "Several scales", "Follow the change from i to j under the radical.",
    row(sum, sq(par(f(row(xi,"-",r(row(f("1","n"), {operator:"sum",lower:"j=1",upper:"n"},
      {base:"x",sub:"j",sup:"2"}))),"σ"))))),
  test("chain", "Repeated grouping", "Which symbol should stop shrinking first?",
    row("a+",par(row("b+",par(row("c+",par(row("d+",par("e"))))))))),
  test("baseline", "A control", "No enclosing group. All three KP results should coincide.",
    row(sum,f(xi,"n")))
];
