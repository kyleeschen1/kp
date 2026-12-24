import test from "node:test";
import assert from "node:assert/strict";
import {initialSum,notation,requestName,roles,uses} from "../src/experiments/math-layout/night/indexed-sum.ts";
import {product} from "../src/experiments/math-layout/night/matrix-example.ts";
import {layout} from "../src/experiments/math-layout/layout.ts";
import {tex} from "../src/experiments/math-layout/cases.ts";

test("a fresh rename preserves both uses of the bound name and all pairs, even at zero",()=>{
  const before=initialSum();
  const after=requestName("j","k");
  assert.equal(after.kind,"verified");
  assert.equal(after.source.body.sourceLatex,"a_{ik}x_{k}");
  for(const model of [before,after]){
    assert.equal(model.scope.binderDeclarationId,uses.counter);
    assert.deepEqual(model.scope.boundReferenceIds,[uses.column,uses.component]);
    assert.deepEqual(model.terms.map(t=>t.amount),[-2,3,0]);
    assert.equal(model.output,1);
    assert.deepEqual(model.column,[2,1]);
    assert.equal(model.terms.flatMap(t=>t.refs).length,6);
    model.terms.forEach(({index,refs,pair})=>{
      assert.equal(pair,product.cell(1,1).dot.pairs[index-1]);
      assert.deepEqual(refs.map(ref=>ref.index),[index,index]);
      assert.deepEqual(refs.map(ref=>ref.from),model.scope.boundReferenceIds);
    });
    for(const times of [false,true]){
      const {sum,expansion}=notation(model,times);
      assert.equal(tex(sum).split(model.letter).length-1,3);
      assert.equal(tex(expansion).replaceAll("⋅",""),"y_{2}=a_{21}x_{1}+a_{22}x_{2}+a_{23}x_{3}");
      assert.equal(layout(expansion).marks.filter(m=>m.kind==="glyph"&&m.char==="⋅").length,times?3:0);
    }
  }
  assert.deepEqual(after.terms,before.terms);
});

test("changing just one reference or capturing the free i leaves the last legal binding available",()=>{
  for(const role of roles){
    const partial=requestName("j","k",role);
    assert.equal(partial.kind,"gap");
    assert.equal(partial.code,"finite-binder-scope.reference-symbol-mismatch");
  }
  const clash=requestName("k","i");
  assert.equal(clash.kind,"gap");
  assert.equal(clash.code,"capture");
});
