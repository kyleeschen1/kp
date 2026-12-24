import test from "node:test";
import assert from "node:assert/strict";
import { checkReference } from "../src/experiments/math-layout/course/reference.ts";
import { classify,surfaces,hessianTable } from "../src/experiments/math-layout/course/hessian-table.ts";
import { shapeChecks,shapes,matrixTable } from "../src/experiments/math-layout/course/matrix-table.ts";
import { typeset } from "../src/experiments/math-layout/face/typeset.ts";

test("all matrix shape pairs give directed products, sums, Gram matrices, inverse conditions and forms",()=>{
  checkReference(matrixTable);
  for(const a of shapes)for(const b of shapes){
    const results=shapeChecks(a,b);
    const size=(ok:boolean,r:string,c:string)=>ok?r+" × "+c:"Undefined";
    assert.deepEqual(results.map(r=>r.outcome),[
      size(a===b,a[0]!,a[1]!),size(a[1]===b[0],a[0]!,b[1]!),size(a[0]===b[1],b[0]!,a[1]!),
      size(true,a[1]!,a[1]!),size(a[0]===a[1],a[0]!,a[1]!),size(a[0]===a[1],"1","1")
    ]);
    if(a[0]===a[1])assert.match(results[4]!.reason,/invertible/);
    for(const item of results)assert.ok(typeset(item.formula).marks.length>0);
  }
  assert.throws(()=>shapeChecks("0","11"));
});
test("one Hessian is consistent with three distinct outcomes because the quartic term vanishes at second order",()=>{
  checkReference(hessianTable);
  for(const s of surfaces){
    assert.deepEqual(s.gradient.map(v=>v||0),[0,0]);
    if(s.test!=="Inconclusive")assert.equal(s.test,s.verdict);
    for(const axis of ["x","y","both"])for(const t of [-1,-.5,0,.01,.8,1]){
      const p=s.slice(t,axis);
      const diff=p.height-p.estimate;
      const v=s.id==="positive"?1:s.id==="negative"?-1:0;
      assert.ok(Math.abs(diff-v*p.y**4)<1e-12);
    }
  }
  const last=surfaces.slice(-3);
  assert.equal(new Set(last.map(s=>s.verdict)).size,3);
  for(const s of last)assert.deepEqual(s.matrix,[[2,0],[0,0]]);
  assert.equal(classify([[2,2],[2,4]]).test,"Strict minimum");
  assert.throws(()=>classify([[1,2],[0,1]]));
  assert.throws(()=>classify([[NaN,0],[0,2]]));
  assert.throws(()=>last[0]!.slice(NaN,"x"));
});
