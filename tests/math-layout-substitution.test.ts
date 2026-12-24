import assert from "node:assert/strict";
import test from "node:test";
import { denominator, numerators, predict, separate, transfer } from "../src/experiments/math-layout/night/substitution.ts";

test("the derivative piece and the constant piece reconstruct every numerator and primitive", () => {
  const rows = [...numerators, transfer, { ...numerators[2], b:2 }].map(separate);
  assert.deepEqual(rows.map(v => [v.numerator,v.match+v.rest,v.result]),[
    ["2x+2","q′","L"],["x+1","q′/2","L/2"],["2x+3","q′+1","L+R"],
    ["x","q′/2−1","L/2−R"],["1","1","R"],["4x+1","2q′−3","2L−3R"],["2x+2","q′","L"]
  ]);
  for (const { input, primitive, a, r } of rows) {
    assert.deepEqual([a*2,2*a+r],[input.m,input.b]);
    for (const x of [-10,-3,-1.5,-1,0,.5,1,4,9]) {
      const q = denominator.q(x), h = 1e-5;
      assert.equal(q,x*x+2*x+5);
      assert.ok(q >= 4);
      assert.equal(input.m*x+input.b, a*denominator.derivative(x)+r);
      const diff = (primitive(x+h)-primitive(x-h))/(2*h);
      assert.ok(Math.abs(diff-(input.m*x+input.b)/q)<1e-8);
    }
  }
  assert.throws(() => separate({...transfer,m:NaN}));
});

test("a coefficient check can give a hint without revealing the held-out answer", () => {
  assert.match(predict(["2","−3"]),/Both/);
  assert.match(predict(["2","-3"]),/Both/);
  assert.match(predict(["","-3"]),/Enter/);
  assert.match(predict(["2","1"]),/constant/);
  assert.match(predict(["4","1"]),/first/);
  assert.doesNotMatch(predict(["1","3"]),/[23]/);
});
