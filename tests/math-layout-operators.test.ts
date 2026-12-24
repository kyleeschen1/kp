import { strict as assert } from "node:assert";
import test from "node:test";
import { layout, glyphHeight } from "../src/experiments/math-layout/layout.ts";
import { operators, integral } from "../src/experiments/math-layout/operators.ts";
import { operatorCases } from "../src/experiments/math-layout/operator-cases.ts";
import { tex } from "../src/experiments/math-layout/cases.ts";

test("every large operator changes size on the axis, with side or stacked bounds by semantic class", () => {
  for (const operator of Object.keys(operators) as (keyof typeof operators)[]) {
    const input = { operator, lower:"a", upper:"n" };
    const large = layout(input), small = layout(input, "text");
    const sign = large.marks[0]!;
    assert.ok(glyphHeight(sign) > 1.4 * glyphHeight(small.marks[0]!));
    assert.ok(Math.abs(layout({operator}).rise - layout({operator}).depth - .5) < 1e-6);
    const upper = large.marks.find(m => m.id.includes(".upper"))!;
    assert.equal(upper.x >= layout({operator}).width, integral(operator));
    assert.ok(small.marks.find(m => m.id.includes(".upper"))!.x > 0);
    assert.equal(tex(input).trim(),"\\"+operator+"_{a}^{n}");
  }
  for (const {notation} of operatorCases) for (const style of ["display","text"] as const) {
    const b = layout(notation,style);
    assert.ok(b.width > 0 && Number.isFinite(b.rise + b.depth + b.width));
    assert.equal(b.marks.length,new Set(b.marks.map(m => m.id)).size);
  }
});

test("limits can be explicitly moved and the old summation uses the same box", () => {
  assert.deepEqual(layout({sumFrom:"a",to:"b"}), layout({operator:"sum",lower:"a",upper:"b"}));
  const stacked = layout({operator:"int",limits:"stack",lower:"j",upper:"3"});
  assert.ok(stacked.rise > layout({operator:"int",lower:"j",upper:"3"}).rise);
  for (const style of ["display","text"] as const) {
    assert.ok(layout({operator:"iiint"},style).width > layout({operator:"iint"},style).width);
    assert.ok(layout({operator:"iint"},style).width > layout({operator:"int"},style).width);
  }
});
