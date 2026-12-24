import test from "node:test";
import assert from "node:assert/strict";
import { tokenizeLatex } from "../src/math/latex-tokenizer.ts";
import { compileExpression, constant } from "../src/math/expression.ts";
import { createKpScalarExpression, evaluateKpTypedMatrix } from "../src/math/typed-semantic-math.ts";
import { cases, slotChecks, tex } from "../src/experiments/math-layout/cases.ts";
import { layout, LayoutGap, type Box } from "../src/experiments/math-layout/layout.ts";
import { directEquation } from "../src/experiments/math-layout/night/equation.ts";
import { sampleSlot, slotPlan } from "../src/experiments/math-layout/slot-motion.ts";
import { lesson, readFormula, type Vocabulary } from "../src/experiments/math-layout/latex/meaning.ts";
import { project, sourceText } from "../src/experiments/math-layout/latex/projection.ts";
import { importedStep } from "../src/experiments/math-layout/latex/rewrite.ts";

function read(source: string, names: Vocabulary = lesson) {
  const r = readFormula(source, names);
  assert.equal(r.kind, "read", JSON.stringify(r.kind === "repair" && r));
  return r;
}

function ink(box: Box) {
  return { ...box, marks: box.marks.map(({ occurrence, ...mark }) => mark) };
}

test("twelve untouched TeX sources reconstruct both styles including the deliberate bracket limitation", () => {
  assert.equal(cases.length, 12);
  for (const specimen of [...cases, ...slotChecks]) {
    const source = tex(specimen.notation);
    const result = read(source);
    const written = project(result.written);
    assert.equal(tex(written), source, specimen.id);
    for (const symbol of result.symbols) assert.equal(sourceText(source, symbol.written), symbol.written.name);
    for (const style of ["text","display"] as const) {
      if (specimen.id === "stretch") {
        assert.throws(() => layout(written, style), (e: unknown) => e instanceof LayoutGap && e.path === "root.left");
      } else assert.deepEqual(ink(layout(written, style)), ink(layout(specimen.notation, style)), specimen.id);
    }
  }
  assert.throws(() => tokenizeLatex("[3]"));
});

test("the typed source, rule, fan-out and retained poses agree without re-reading rendered strings", () => {
  const source = " y = \\frac{ a ( b + c ) }{d+1}+z ";
  const parsed = read(source);
  const result = importedStep(parsed);
  assert.equal(result.kind, "verified");
  assert.equal(parsed.value.kind, "typed-equation");
  const direct = directEquation();
  assert.deepEqual(parsed.value.right.expression, direct.source.right.expression);
  assert.deepEqual(result.comparison.target, direct.target);
  assert.deepEqual(result.comparison.intent, direct.intent);
  assert.equal(result.condition.excluded, -1);
  for (const d of result.descendants) {
    assert.equal(d.span.start, source.indexOf(" a ") + 1);
    assert.equal(sourceText(source, d.span), "a");
  }
  for (const display of [false,true]) {
    const plan = slotPlan(display, result.step);
    for (const p of [0,.25,.45,.75,.91,1,.89,.75])
      assert.deepEqual(sampleSlot(plan, p), sampleSlot(slotPlan(display), p));
  }
  for (const changed of ["d+2","1+d","d+1.0","e+1"])
    assert.equal(importedStep(read(source.replace("d+1",changed))).kind, "unavailable");
  const rebound = new Map(lesson).set("a", { role: "number", value: createKpScalarExpression({ id: "special", expression: constant(3) }) });
  assert.equal(importedStep(read(source, rebound)).kind, "unavailable");
  const target = read(tex(slotChecks[2]!.notation));
  assert.equal(target.value.kind, "typed-equation");
  assert.deepEqual(target.value.right.expression, direct.target.right.expression);
});

test("lesson names separate a call, two factors and an existing object used twice", () => {
  for (const input of ["f(x)", "2f(x)", "-f(x)", "f(x)^2"]) assert.equal(read(input).value.kind, "symbolic");
  const scalar = createKpScalarExpression({ id: "parameter.f", expression: constant(5) });
  const factors: Vocabulary = new Map([["f", { value: scalar, role: "factor" }]]);
  const fn: Vocabulary = new Map([["f", { value: { kind: "unary", name: "sin" }, role: "function" }]]);
  const named: Vocabulary = new Map([["ab", { value: scalar, role: "whole name" }]]);
  const evaluate = (source: string, vocabulary = lesson) => {
    const parsed = read(source, vocabulary).value;
    assert.equal(parsed.kind, "scalar-expression");
    return compileExpression(parsed.expression)({ x: 2, a: 2, b: 4, c: 5 });
  };
  assert.equal(evaluate("f(x)", factors), 10);
  assert.equal(evaluate("2f(x)", fn), 2 * Math.sin(2));
  assert.equal(evaluate("ab+ac"), 18);
  assert.equal(evaluate("ab", named), 5);
  assert.equal(evaluate("-x^2"), -4);
  assert.equal(evaluate("(-x)^2"), 4);
  assert.equal(evaluate("\\sin x^2"), Math.sin(4));
  assert.equal(evaluate("(\\sin x)^2"), Math.sin(2)**2);
  const refs = read("f + f", factors).symbols;
  assert.equal(refs[0]?.declaration?.value, scalar);
  assert.equal(refs[1]?.declaration?.value, scalar);
  assert.notEqual(refs[0]?.written.start, refs[1]?.written.start);
  const slash = read("0/x"), stacked = read("\\frac{0}{x}");
  assert.equal(stacked.value.kind, "scalar-expression");
  assert.equal(stacked.value.expression.kind, "divide");
  assert.equal(slash.value.kind, "scalar-expression");
  assert.deepEqual(slash.value.expression, stacked.value.expression);
  assert.notDeepEqual(project(slash.written), project(stacked.written));
});

test("bound indices end at the summand, rectangular cells become typed values and slots stay empty", () => {
  const sum = read("\\sum_{i=i}^{n}x_i y_i+i");
  assert.deepEqual(sum.symbols.map(s => [s.written.name, s.role]), [
    ["i","binding"], ["i","free"], ["n","free"], ["x","free"], ["i","bound"], ["y","free"], ["i","bound"], ["i","free"]
  ]);
  assert.equal(sum.symbols[6]?.binder, sum.symbols[0]?.written);
  const matrix = read(tex(cases.find(c => c.id === "matrix")!.notation)).value;
  assert.equal(matrix.kind, "typed-matrix");
  assert.deepEqual(evaluateKpTypedMatrix(matrix, { a: 3, b: 5, c: 2, y: 4 }), [[1,4],[16,100]]);
  for (const slot of slotChecks.slice(0,2)) {
    assert.equal(read(tex(slot.notation)).value.kind, "symbolic");
  }
});

test("located repairs for malformed, unsupported and excessive inputs", () => {
  for (const input of ["", "a+","\\frac{x}", "2@x","x^2^3","x__3","\\sqrt[3{x}","\\input{x}", "a 2",
    "\\begin{bmatrix}1&2\\\\3\\end{bmatrix}", "x=".repeat(700), "(".repeat(60)+"x"+")".repeat(60)]) {
    const r = readFormula(input);
    assert.equal(r.kind,"repair", input);
    assert.ok(r.offset >= 0 && r.offset <= input.length && r.expected.length > 0);
    if (input === "2@x") assert.equal(r.offset, 1);
  }
});
