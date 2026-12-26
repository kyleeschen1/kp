import {test} from "node:test";
import assert from "node:assert/strict";
import {clock,lessons,station} from "../src/experiments/math-layout/captions/score.ts";
import {captionPage} from "../src/experiments/math-layout/captions/page.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";

test("the turn borrows scroll distance without separating captions, in either direction",()=>{
  for(const stops of [[0,47,129,211],[0,82,200.125,282.35],[0,118,306.8,442.5]] as const){
    const map=clock(151.7,stops,20,844,412.3);
    let prev=-Infinity;
    for(let y=0;y<=map.end+500;y+=.25){
      const {shift,pin,inside,progress}=map.at(y);
      const visible=y-shift;
      assert.ok(visible>=prev-1e-9);
      if(inside){
        assert.ok(Math.abs(visible-map.origin-stops[2])<1e-9);
        assert.ok(Math.abs(pin-stops[2])<1e-9);
        assert.ok(Math.abs(map.seek(progress)-Math.min(y,map.end))<1e-9);
        assert.equal(map.at(y).reveal,1);
      }else if(y>map.start+.25||y<map.start)assert.ok(visible>prev);
      prev=visible;
    }
    for(const i of [3,2,1,0,1,2,3]){
      const sample=map.at(map.stops[i]!);
      assert.equal(sample.index,i);
      assert.ok(Math.abs(sample.pin-stops[i]!)<1e-9);
    }
    const explain=map.stops[1]!;
    const delta=map.at(explain+1).pin-map.at(explain).pin;
    assert.ok(delta>0&&delta<1);
    assert.equal(map.at(map.release+100).shift,map.added);
    assert.equal(map.at(map.release).progress,1);
    assert.equal(map.at(map.start).progress,0);
    assert.equal(map.at(map.start-20).reveal,0);
    assert.ok(Math.abs(map.at(map.seek(.5)).progress-.5)<1e-9);
  }
  assert.throws(()=>clock(0,[0,10,10,20],20,700,0),LayoutGap);
});

test("the arrow sits at 56% of the viewport unless the illustration needs more room",()=>{
  assert.equal(station(844,280,20),844*.56);
  assert.equal(station(650,380,20),400);
  assert.equal(station(320,280,20),undefined);
  const map=clock(150,[0,61,142,265],20,844,0);
  for(const i of [0,1,2,3,2,1,0])assert.equal(map.at(map.stops[i]!).matrix,i===0?0:1);
});

test("rotation blocks have distinct addresses, one operation and at most two subjects per cue",()=>{
  assert.doesNotMatch(captionPage().replaceAll("<mi>θ</mi>",""),/θ/);
  const ids=Array.from(captionPage().matchAll(/ id="([^"]+)"/g),m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const {id,cues} of lessons){
    assert.deepEqual(cues.map(c=>c.kind),["introduce","explain","transform","compare"]);
    for(const cue of cues){
      assert.ok(cue.focus.length<=2);
      assert.ok(ids.includes(id+"-"+cue.id));
    }
  }
});
