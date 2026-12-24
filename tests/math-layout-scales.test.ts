import {test} from "node:test";
import assert from "node:assert/strict";
import {extent} from "../src/experiments/math-layout/face/box.ts";
import {prepareOrder,shareStep,pinStep,trackInput,lensWindow,type Poses} from "../src/experiments/math-layout/studies/shared-proof.ts";

test("synchronized views receive the identical sample and a separate replay never advances the pin",()=>{
  const r=prepareOrder("fg"),receipts:Poses[]=[];
  let calls=0;
  const view=shareStep({...r.plan,sample:p=>{calls++;return r.plan.sample(p);}},
    Array.from({length:3},()=>poses=>receipts.push(poses)));
  const replay=shareStep(r.plan,[]);
  const pinned=pinStep(r,.98);
  const before=structuredClone(pinned);
  for(const p of [0,.321,.25,1,.5,0]){
    const frame=view.seek(p);
    assert.equal(view.seek(p),frame);
    assert.equal(view.samples(),calls);
    assert.equal(receipts.length,3*calls);
    for(const ink of receipts.slice(-3))assert.equal(ink,frame);
    replay.seek(1-p);
    assert.equal(view.frame(),frame);
    assert.deepEqual(replay.seek(p),frame);
  }
  assert.equal(view.samples(),6);
  assert.equal(pinned.index,1);
  assert.equal(pinStep(prepareOrder("gf"),1).order,"gf");
  assert.deepEqual(pinned,before);
  assert.throws(()=>pinStep(r,Number.NaN),/position/);
  assert.throws(()=>view.seek(-.001),/position/);
});

test("follow either descendant through duplication and replacement without a jump or clipped body",()=>{
  for(const order of ["fg","gf"] as const){
    const r=prepareOrder(order);
    for(const i of [0,1] as const){
      let previous:{x:number;y:number}|undefined;
      for(let k=0;k<=1000;k++){
        const frame=r.plan.sample(k/1000),t=trackInput(r,frame,i);
        for(const width of [2.55,4.1,6]){
          const {inside}=lensWindow(r,frame,i,width);
          assert.ok(inside.has(t.key));
        }
        const ink=extent(frame.filter(m=>m.opacity>0).map(m=>({...r.plan.material.get(m.key)!.mark,x:m.x,y:m.y,size:m.sy})));
        assert.ok(ink.top>=-r.plan.rise&&ink.bottom<=r.plan.depth);
        assert.ok(ink.left>=-r.plan.width/2&&ink.right<=r.plan.width/2);
        const chosen=frame.find(m=>m.key===t.key);
        assert.ok(chosen&&chosen.opacity>0&&chosen.sx>0);
        assert.equal(r.plan.material.get(t.key)?.mark.symbol,"x");
        if(previous)assert.ok(Math.hypot(t.x-previous.x,t.y-previous.y)<.07);
        previous=t;
      }
    }
    const uses=(p:number)=>[trackInput(r,r.plan.sample(p),0).key,trackInput(r,r.plan.sample(p),1).key];
    assert.equal(new Set(uses(0)).size,1);
    assert.equal(new Set(uses(1)).size,2);
    assert.throws(()=>trackInput(r,[],0),/visible use/);
  }
});
