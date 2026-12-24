import {test} from "node:test";
import {strict as assert} from "node:assert";
import {slotPlan} from "../src/experiments/math-layout/slot-motion.ts";
import {sampleSlot} from "../src/experiments/math-layout/slot-sample.ts";

test("prepared slots survive serialization without relying on shared object addresses",()=>{
  for(const display of [true,false]){
    const live=slotPlan(display);
    const saved:typeof live=JSON.parse(JSON.stringify(live));
    assert.notEqual(saved.tracks.find(t=>t.role==="copy"),saved.copy);
    assert.deepEqual(saved.tracks.map(t=>[t.m.id,t.m.occurrence,t.end?.occurrence]),
      live.tracks.map(t=>[t.m.id,t.m.occurrence,t.end?.occurrence]));
    for(let i=0;i<=1000;i++)assert.deepEqual(sampleSlot(saved,i/1000),sampleSlot(live,i/1000));
  }
});
