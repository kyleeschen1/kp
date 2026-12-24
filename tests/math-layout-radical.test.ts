import test from "node:test";
import assert from "node:assert/strict";
import {rootStudy,rootFrame} from "../src/experiments/math-layout/night/root-study.ts";
import {cases,tex} from "../src/experiments/math-layout/cases.ts";
import {layout,thickness,LayoutGap} from "../src/experiments/math-layout/layout.ts";

function close(a:number,b:number){assert.ok(Math.abs(a-b)<1e-9, a+" differs from "+b);}

test("the original indexed case and sum of squares retain each native position except the custom hook",()=>{
  const original=cases.find(c=>c.id==="radical")!;
  const example=rootStudy(true,false).states[2];
  assert.equal(tex(example.n),tex(original.notation));
  const reference=layout(original.notation);
  close(example.box.width,reference.width);
  close(example.box.rise,reference.rise);
  close(example.box.depth,reference.depth);
  for(const indexed of [true,false])for(const squares of [true,false]){
    const study=rootStudy(indexed,squares);
    for(const [i,state] of study.states.entries()){
      const {roof,marks}=rootFrame(study,i/2);
      close(roof.width,state.roof.width);
      close(roof.x,state.roof.x);
      close(roof.y,state.roof.y);
      assert.equal(marks.filter(m=>m.visible).length,state.positions.size);
      for(const m of marks.filter(m=>m.visible)){
        const endpoint=state.positions.get(m.key)!;
        close(m.x,endpoint.x);
        close(m.y,endpoint.y);
        if(endpoint.kind==="rule") close(m.width,endpoint.width);
      }
    }
    assert.notEqual(study.states[0].hook.face,study.states[2].hook.face);
  }
});

test("the transformed diagonal reaches the joint and the index stays above the check and left of the stem",()=>{
  for(const squares of [false,true]){
    const plan=rootStudy(true,squares);
    const width=layout("3","small").width*.5;
    for(let step=0;step<=1000;step++){
      const {foot,corner,leg,shoulder,roof,marks}=rootFrame(plan,step/1000);
      close(foot.x+leg.length*Math.cos(leg.angle),corner.x);
      close(foot.y+leg.length*Math.sin(leg.angle),corner.y);
      close(roof.y,corner.y);
      close(roof.x+thickness/2,corner.x);
      close(foot.x-shoulder.x,.217);
      close(foot.y-shoulder.y,.42);
      const index=marks.find(m=>m.key==="index")!;
      const onLeg=corner.x+(foot.x-corner.x)*(index.y-corner.y)/(foot.y-corner.y);
      assert.ok(index.x+width+thickness < onLeg);
      assert.ok(index.y+thickness < shoulder.y);
      const bar=marks.find(m=>m.key==="fraction.bar")!;
      if(bar.visible){
        const x=marks.find(m=>m.key==="x")!;
        assert.ok(x.y+plan.topDepth+thickness<bar.y);
      }
    }
    assert.throws(()=>rootFrame(plan,NaN),LayoutGap);
  }
});
