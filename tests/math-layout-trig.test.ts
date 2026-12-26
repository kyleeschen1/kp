import test from "node:test";
import assert from "node:assert/strict";
import {drawing,scene} from "../src/experiments/math-layout/trig/model.ts";
import {radian} from "../src/experiments/math-layout/circle/model.ts";

const stops=[100,350,650,900,1250];
test("a scroll position determines the same angle on both passes",()=>{
  const at=(y:number)=>scene(stops,y,400,false);
  assert.equal(at(350).degrees,radian);
  assert.equal(at(650).legs,1);
  assert.equal(at(1250).degrees,0);
  assert.equal(scene(stops,1250,0,true).degrees,360);
  const frames=Array.from({length:171},(_,i)=>at(i*10));
  for(let i=170;i>=0;i--){
    const state=at(i*10);
    assert.deepEqual(state,frames[i]);
    assert.ok(state.degrees>=0&&state.degrees<=360);
    assert.doesNotMatch(JSON.stringify(drawing(state)),/NaN|Infinity|undefined/);
  }
});
test("wave and rotating point share a height across a whole revolution",()=>{
  for(const d of [0,30,45,90,135,180,250,270,315,360]){
    const frame=drawing(scene(stops,1250+d,360,false));
    assert.equal(frame.point.split(" ")[1],frame.tip.split(" ")[1]);
    assert.ok(frame.trace.endsWith(frame.tip));
  }
});
