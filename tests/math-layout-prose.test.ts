import {strict as assert} from "node:assert";
import test from "node:test";
import {paragraphFrame,plan,letter,phrase} from "../src/experiments/math-layout/night/paragraph-frame.ts";
import {glyphHeight,LayoutGap} from "../src/experiments/math-layout/layout.ts";
import {sampleSlot} from "../src/experiments/math-layout/slot-motion.ts";

test("paragraph reservation changes only on settled boundaries and contains both presentations",()=>{
  const full=paragraphFrame(0).fit(true);
  assert.equal(full.width,phrase.width);
  let previous=paragraphFrame(0).fit(false);
  const changes:number[]=[];
  for(let tick=0;tick<=1000;tick++){
    const state=paragraphFrame(tick/1000),compact=state.fit(false);
    assert.deepEqual(state.fit(true),full);
    assert.ok(state.visible>=letter.width-1e-10&&state.visible<=compact.width+1e-10);
    assert.ok(compact.rise<=full.rise);
    if(compact.width!==previous.width||compact.rise!==previous.rise)changes.push(tick);
    previous=compact;
    state.poses.forEach(({y,opacity},i)=>{
      const m=plan.tracks[i]!.m;
      if(!opacity||m.kind==="rule"||!m.occurrence||m.char!=="a")return;
      assert.ok(y-glyphHeight(m)>=-compact.rise-1e-10,"Top of selected a at "+tick);
    });
  }
  assert.deepEqual(changes,[51,700,950]);
  for(const t of [0,.25,.5,.75,1])assert.deepEqual(paragraphFrame(t).poses,sampleSlot(plan,t));
  assert.throws(()=>paragraphFrame(-1),LayoutGap);
});
