import test from "node:test";
import {strict as assert} from "node:assert";
import {cases,project,prompt,ratio,routes,solution,vector} from "../src/experiments/math-layout/night/least-squares.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout.ts";

test("all four entrances share the same projection and an exact residual test",()=>{
  assert.deepEqual(routes.map(r=>r.id),["arithmetic","calculus","geometry","statistics"]);
  const fits=cases.map(({x,y})=>project(x,y));
  assert.deepEqual(fits.map(f=>f.conclusion),["Guaranteed","Fails here","Coincidence"]);
  assert.deepEqual(fits.map(f=>vector(f.residual,f.d)),["[−1, 1]","[0, 3]","[1, −2, 1]"]);
  assert.deepEqual(fits.map(f=>vector(f.fitted,f.d)),["[2, 2]","[1, 0]","[1, 2, 3]"]);
  const change=project(cases[2].x,[2,0,5]);
  assert.equal(ratio(change.total,change.d),"−2/7");
  for(const fit of [...fits,change]){
    assert.equal(fit.orthogonality,0);
    assert.ok(Math.abs(fit.derivative(fit.n/fit.d))<1e-10);
    assert.ok(fit.derivative(fit.n/fit.d-1)<0&&fit.derivative(fit.n/fit.d+1)>0);
    assert.equal(fit.y.every((_,j)=>project(fit.x,fit.y.map((_,i)=>Number(i===j))).total===0),fit.guaranteed);
  }
  assert.ok(project([-3,-3],[0,4]).guaranteed);
  assert.throws(()=>project([0,0],[1,2]),LayoutGap);
  assert.throws(()=>project([1],[2,3]),LayoutGap);
  assert.throws(()=>project([.25],[1]),LayoutGap);
  assert.throws(()=>ratio(1,0),LayoutGap);
});
test("the transfer has no explicit intercept, but both columns add to ones and the duplicate preserves the fit",()=>{
  const item=prompt(),key=solution(item.ref);
  assert.deepEqual(Object.keys(item),["ref","first","second","y","text"]);
  assert.deepEqual(key.constant,[1,1,1]);
  assert.deepEqual(key.residual,[2,0,-2]);
  assert.deepEqual(key.dotProducts,[0,0]);
  assert.notDeepEqual(key.duplicate[0],key.duplicate[1]);
  for(const b of key.duplicate){
    assert.deepEqual(item.first.map((v,i)=>v*(b[0]!+b[2]!)+item.second[i]!*b[1]!),key.fitted);
  }
  assert.throws(()=>solution("retired"),LayoutGap);
});
