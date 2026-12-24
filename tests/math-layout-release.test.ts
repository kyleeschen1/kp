import {test} from "node:test";
import assert from "node:assert/strict";
import {factorStudy} from "../src/experiments/math-layout/course/factor-math.ts";
import {pieceTracks} from "../src/experiments/math-layout/course/piece-tracks.ts";
import {examples,extraction} from "../src/experiments/math-layout/studies/extract.ts";
import {prepareRelease} from "../src/experiments/math-layout/course/release.ts";
import {ink} from "../src/experiments/math-layout/face/box.ts";

test("a numerator clears the rule before descent through equal, changing and fixed bar widths",()=>{
  for(const [id] of examples){
    const {from,to,law}=extraction(id);
    const frames=Array.from({length:1001},(_,i)=>law.sample(i/1000));
    for(const [i,frame] of frames.entries()){
      assert.ok(frame.gap>=law.margin-1e-8);
      assert.ok(frame.v===0||frame.horizontal>0);
      assert.ok(frame.marks.every(m=>m.sx>0&&m.sy>0&&Number.isFinite(m.sx+m.sy+m.x+m.y)));
      const q=frame.marks.find(m=>m.part==="divisor");
      if(id!=="wide"){
        assert.equal(q!.mark.kind,"glyph");
        assert.ok(Math.abs(q!.x+q!.sx*q!.mark.glyph.width/2-(frame.bar.left+frame.bar.right)/2)<1e-8);
      }
      if(id==="same")assert.ok(Math.abs(frame.marks[0]!.x-frames[0]!.marks[0]!.x)<1e-8);
      if(id==="wide")assert.ok(Math.abs(frame.bar.sx-frames[0]!.bar.sx)<1e-8);
      if(i%10===0)assert.deepEqual(frame,law.sample(i/1000));
    }
    for(const [box,frame] of [[from,frames[0]!],[to,frames.at(-1)!]] as const)for(const m of frame.marks){
      const final=box.marks.find(x=>x.occurrence===m.key)!;
      const b=ink({...final,x:final.x-box.width/2});
      assert.equal(m.mark.kind==="glyph"?m.mark.glyph.id:"bar",final.kind==="glyph"?final.glyph.id:"bar");
      for(const k of ["top","bottom","left","right"] as const)assert.ok(Math.abs(m[k]-b[k])<1e-9);
    }
    if(id==="four"){
      const fixed=Math.min(...frames.map((_,i)=>law.sample(i/1000,"fixed").gap));
      assert.ok(fixed<-.04);
    }
  }
});
test("the actual factor lesson uses the measured extraction and rejects incomplete bindings",()=>{
  const actual=factorStudy("shared",2);
  assert.equal(actual.kind,"play");
  const proof=pieceTracks(actual.proof),{law,from,to}=extraction("same");
  for(let k=0;k<=250;k++){
    const expected=law.sample(k/250);
    const sample=proof.sample(.25+k/1000);
    for(const [i,m] of expected.marks.entries()){
      const slot=sample.find(p=>p.key===[...proof.states[1]!.marks.keys()][i])!;
      for(const key of ["x","y","sx","sy"] as const)assert.ok(Math.abs(slot[key]-m[key])<1e-8);
    }
  }
  assert.throws(()=>prepareRelease(from.marks,to.marks,{rule:"bar",carry:[]}));
  assert.throws(()=>prepareRelease(from.marks,to.marks.slice(1),{rule:"bar",carry:["carry"]}));
  assert.throws(()=>law.sample(-1));
});
