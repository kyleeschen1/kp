import test from "node:test";
import assert from "node:assert/strict";
import {games} from "../src/experiments/math-layout/night/market-model.ts";
import {changes,curves,explainChange,guide,outcome} from "../src/experiments/math-layout/studies/shock-model.ts";

test("one common shock respects the clearing rule, firm first order conditions and limited model",()=>{
  for(const game of games)for(const [change] of changes)for(let k=0;k<=30;k++){
    const r=outcome(game,change,k/30);
    if(game==="variety"){assert.deepEqual(r,{kind:"conditional",game});continue;}
    assert.equal(r.kind,"computed");
    assert.ok(Math.abs(r.A-r.P-r.Q)<1e-9);
    if(game==="monopoly")assert.ok(Math.abs(r.A-2*r.Q-r.m)<1e-9);
    else if(game==="cournot"){
      const other=r.Q/2;
      assert.ok(Math.abs(r.A-r.m-other-2*r.firmQ!)<1e-9);
    }else assert.ok(Math.abs(r.P-r.m)<1e-9);
    assert.ok(Math.abs(r.profit+r.loss+r.surplus-(r.A-r.m)**2/2)<1e-8);
    assert.ok(Math.abs(r.A-14-(change==="demand"?k/10:0))<1e-10);
    assert.ok(Math.abs(r.m-2-(change==="cost"?k/10:0))<1e-10);
    assert(curves(r).every(c=>c.end.every(v=>v>=0&&v<=18)));
    if(change==="rewrite")assert.deepEqual(r,outcome(game,"demand",0));
  }
  const walk=guide("cost",["P","Q","profit"]);
  assert.deepEqual(walk.map(r=>r.change.kind==="undetermined"?null:r.change.next.P-r.change.old.P),[3,1.5,2,3,null]);
  for(const s of walk)assert.deepEqual(s.values.map(m=>m.id),["P","Q","profit"]);
  const c=explainChange("competition","cost");
  assert.equal(c.kind,"shock");
  assert.deepEqual(curves(c.old)[0],curves(c.next)[0]);
  assert.notDeepEqual(curves(c.old)[1],curves(c.next)[1]);
  assert.equal(explainChange("monopoly","rewrite").kind,"rewrite");
  assert.throws(()=>guide("cost",[]));
  assert.throws(()=>guide("cost",["P","P"]));
  assert.throws(()=>guide("cost",["entry"]));
  assert.throws(()=>outcome("competition","rewrite",Infinity));
  const positions=Array.from({length:1001},(_,i)=>outcome("monopoly","cost",i/1000));
  assert.equal(new Set(positions.map(r=>r.kind==="computed"?r.P:null)).size,1001);
});
