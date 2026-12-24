import test from "node:test";
import assert from "node:assert/strict";
import { landmarks,readingAt,squareProof,stages,valueAt } from "../src/experiments/math-layout/course/complete-square.ts";
import { pieceTracks } from "../src/experiments/math-layout/course/piece-tracks.ts";
import { readFormula } from "../src/experiments/math-layout/latex/meaning.ts";
import { tex } from "../src/experiments/math-layout/cases.ts";
import { compileExpression } from "../src/math/expression.ts";
test("six equations have exactly the same residual, including the operation on both sides",()=>{
  for(const stage of stages){
    assert.deepEqual(stage.left.map((k,i)=>k-stage.right[i]!),[1,6,5]);
    const r=readFormula(tex(stage.notation));
    assert.equal(r.kind,"read");
    assert.equal(r.value.kind,"typed-equation");
    const left=compileExpression(r.value.left.expression),right=compileExpression(r.value.right.expression);
    for(let x=-8;x<=8;x+=.25){
      assert.equal(left({x}),valueAt(stage.left,x));
      assert.equal(right({x}),valueAt(stage.right,x));
      assert.ok(left({x})-right({x})===(x+5)*(x+1));
    }
  }
  for(const side of ["left","right"] as const)
    assert.equal(stages[4]![side][2]-stages[3]![side][2],4);
});
test("the same vertex and both roots survive every seek while the superscript stays attached",()=>{
  const p=pieceTracks(squareProof);
  for(let i=0;i<=1000;i++){
    const t=i/1000,poses=p.sample(t).filter(v=>v.opacity>0);
    for(const role of ["power","x","equals"])assert.equal(poses.filter(v=>v.part===role).length,1);
    if(i%200===0)assert.equal(poses.length,p.states[i/200]!.marks.size);
    for(const k of landmarks){
      const r=readingAt(t,k.id);
      assert.equal(r.height,k.id==="vertex"?-4:k.id==="intercept"?5:0);
      assert.ok(poses.some(m=>k.terms.some(term=>term===m.part)));
    }
  }
  assert.equal(readingAt(1,"vertex").radius,2);
  assert.throws(()=>readingAt(.5,"outside"));
  assert.throws(()=>readingAt(Infinity,"vertex"));
});
