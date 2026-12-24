import assert from "node:assert/strict";
import test from "node:test";
import { edit, impact, product, weight } from "../src/experiments/math-layout/night/matrix-example.ts";
import { evaluateKpTypedMatrix } from "../src/math/typed-semantic-math.ts";

test("one A edit has three different effects while the zero term keeps its identity", () => {
  const read = (p: number, b: 0|1) => product.rows.map(row => row.map(impact(p,b).change));
  const original = read(1,0);
  assert.deepEqual(original.map(row => row.map(v => v.start)),[[9,2,-2],[3,1,5]]);
  assert.deepEqual(original.map(row => row.map(v => v.end)),[[9,2,-2],[11,1,3]]);
  assert.deepEqual(original.map(row => row.map(v => v.delta)),[[0,0,0],[8,0,-2]]);
  assert.deepEqual(original.map(row => row.map(v => v.role)),[
    ["outside","outside","outside"],["responsive","zero","responsive"]]);
  const masked = original[1]![1]!;
  assert.equal(masked.term?.left,edit);
  assert.equal(masked.term?.right,weight);
  assert.equal(masked.term,product.cell(1,1).dot.pairs[2]);
  const alternate = read(1,1);
  assert.equal(alternate[1]![1]!.term,masked.term);
  assert.equal(alternate[1]![1]!.role,"responsive");
  assert.deepEqual(alternate.map(row => row.map(v => v.delta)),[[0,0,0],[8,2,-2]]);
  assert.deepEqual(alternate.map(row => row.map(v => v.start)),[[9,4,-2],[3,2,5]]);
  assert.deepEqual(alternate.map(row => row.map(v => v.end)),[[9,4,-2],[11,4,3]]);
});

test("at every displayed setting the typed sum, readout, and difference row agree", () => {
  for (const b32 of [0,1] as const) for (let step=0;step<=20;step++) {
    const { value,change } = impact(step/20,b32), a23 = 1+step/10;
    const check = evaluateKpTypedMatrix(product.result,{a23,b32});
    for (const cell of product.cells) {
      const { rowIndex:i,columnIndex:j } = cell;
      const { end,delta } = change(cell);
      assert.equal(end,check[i]![j]);
      const sum = cell.dot.pairs.reduce((v,pair) => v+value(pair.product),0);
      assert.ok(Math.abs(sum-end) < 1e-10);
      const effect = i === 0 ? 0 : step/10*value(cell.column.entries[2]!);
      assert.ok(Math.abs(effect-delta)<1e-10);
    }
  }
  assert.throws(() => impact(-.2,0));
  assert.throws(() => impact(NaN,1));
  assert.throws(() => product.cell(2,1));
});
