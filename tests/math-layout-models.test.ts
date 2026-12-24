import assert from "node:assert/strict";
import test from "node:test";
import { checkReference } from "../src/experiments/math-layout/course/reference.ts";
import { dynamics,equations,evolution } from "../src/experiments/math-layout/course/dynamics-table.ts";
import { markets,scenario } from "../src/experiments/math-layout/course/market-reference.ts";
import { games } from "../src/experiments/math-layout/night/market-model.ts";
function close(a:number,b:number,eps=1e-10){
  assert.ok(Math.abs(a-b)<eps,a+" should equal "+b);
}
test("compare first and second derivatives with independent time samples at every rate",()=>{
  checkReference(dynamics);
  for(const e of equations)for(let n=5;n<=25;n++){
    const r=n/10,solution=evolution(e.id,r),h=1e-5;
    const zero=solution.at(0);
    close(zero.y,1);close(zero.v,e.id==="logistic"?r/2:e.id==="decay"?-r:0);
    for(const t of [.01,.1,.5,2,5.5,7.99]){
      const q=solution.at(t),left=solution.at(t-h),right=solution.at(t+h);
      close((right.y-left.y)/(2*h),q.v,1e-7);
      close((right.v-left.v)/(2*h),q.a,1e-7);
      if(e.id==="critical")close(q.y,(1+r*t)*Math.exp(-r*t));
      if(e.id==="free")close(q.y,Math.cos(r*t));
      if(e.id==="logistic")close(q.v,r*q.y*(1-q.y/2));
      assert.ok(q.y>=-1&&q.y<=2);
    }
    assert.ok(evolution("heavy",r).at(8).y>evolution("critical",r).at(8).y);
  }
  assert.throws(()=>evolution("unlisted",1),/listed/);
  assert.throws(()=>evolution("free",Infinity),/rate/);
  assert.throws(()=>evolution("free",1).at(-1),/seconds/);
});
test("same baseline separates cost pass through from a demand shift",()=>{
  checkReference(markets);
  for(const id of games){
    const respond=(shock:"cost"|"demand",p:number)=>scenario(id,shock,p).current;
    const baseline=respond("cost",0);
    assert.deepEqual(respond("demand",0),baseline);
    for(let n=0;n<=30;n++){
      const cost=respond("cost",n/30),demand=respond("demand",n/30);
      if(id==="variety"){
        assert.equal(cost.kind,"conditional");assert.equal(demand.kind,"conditional");
        continue;
      }
      assert.ok(cost.kind==="computed"&&demand.kind==="computed"&&baseline.kind==="computed");
      const share=id==="monopoly"?.5:id==="cournot"?2/3:1;
      close(cost.P-baseline.P,n*share/10);
      close(demand.P-baseline.P,n*(1-share)/10);
      close(cost.Q-baseline.Q,-share*n/10);
      close(demand.Q-baseline.Q,share*n/10);
    }
  }
  assert.throws(()=>scenario("new","cost",.5),/market/);
  assert.throws(()=>scenario("variety","cost",-1),/intervention/);
});
