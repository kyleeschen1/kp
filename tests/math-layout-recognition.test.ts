import test from "node:test";
import { strict as assert } from "node:assert";
import { createKpFtcTutorialDefinition } from "../src/tutorial/ftc-tutorial-module.ts";
import { intervals } from "../src/experiments/math-layout/intervals.ts";
import { integralSteps,q } from "../src/experiments/math-layout/course/integral-steps.ts";
import { compileProof,part,row } from "../src/experiments/math-layout/course/proof-motion.ts";
import { area,areaDurations,strip,height } from "../src/experiments/math-layout/course/area-model.ts";

test("the FTC reading uses established intervals and scrubbing inverts nonuniform elapsed time",()=>{
  const spans=createKpFtcTutorialDefinition().timeline.spans;
  assert.deepEqual(areaDurations,["area","strip","convergence","identity"].map(k=>{
    const s=spans.find(s=>s.id==="pace.ftc."+k)!;
    return s.endMs-s.startMs;
  }));
  const t=intervals(5,areaDurations.reduce((a,b)=>a+b),areaDurations);
  for(let i=0;i<=1000;i++)assert.ok(Math.abs(t.progress(t.elapsed(i/1000))-i/1000)<1e-10);
  for(const d of [[1],[0,2],[NaN,2],[2,2]])assert.throws(()=>intervals(3,3,d),/duration/);
});
test("a continuous height has the same limit from both directions and zero width has no quotient",()=>{
  assert.equal(area(0),0);
  for(const b of [.75,1,1.5,2.35,3.25])for(const side of [-1,1] as const){
    assert.equal(strip(b,0,side).average,null);
    assert.equal(strip(b,1,side).average,null);
    assert.ok(Math.abs((area(b+1e-5)-area(b-1e-5))/2e-5-height(b))<1e-8);
    for(let i=1;i<1000;i++){
      const f=strip(b,i/1000,side);
      assert.equal(Math.sign(f.delta),side);
      assert.ok(f.average && Math.abs(f.average-f.limit)<=Math.abs(f.width)+1e-8);
      assert.ok(Math.abs(f.average*f.width-f.delta)<1e-9);
    }
  }
  assert.throws(()=>strip(0,1));
  assert.throws(()=>strip(1,NaN));
});
test("the extra one has a single retained owner across all six steps and differentiates to the remainder",()=>{
  const plan=compileProof(integralSteps);
  for (const x of [-9,-3,-1,0,1,7]){
    const diff=(f:(x:number)=>number)=>(f(x+1e-5)-f(x-1e-5))/2e-5;
    assert.ok(Math.abs(diff(q.R)-1/q.q(x))<1e-8);
    assert.ok(Math.abs(diff(y=>q.L(y)+q.R(y))-(2*x+3)/q.q(x))<1e-8);
  }
  for(let i=0;i<=500;i++){
    const poses=plan.sample(i/500);
    assert.equal(poses.length,new Set(poses.map(p=>p.key)).size);
    assert.ok(poses.every(p=>Number.isFinite(p.x+p.y+p.sx+p.sy+p.opacity)));
    if(i>=100)assert.equal(poses.filter(p=>p.part==="unit"&&p.opacity===1).length,1);
    if(i%100===0) {
      const settled=plan.states[i/100]!.marks;
      const visible=poses.filter(p=>p.opacity>0);
      assert.equal(visible.length,settled.size);
      for(const v of visible){
        const m=settled.get(v.key)!.mark;
        assert.ok(Math.abs(m.x-v.x)+Math.abs(m.y-v.y)<1e-9);
        assert.ok(Math.abs(v.sx-m.size*(m.kind==="glyph"?1:m.width))<1e-10);
      }
    }
  }
  for(let i=201;i<300;i++){
    const poses=plan.sample(i/500);
    const left=poses.filter(v=>v.part==="first.dx");
    const right=poses.find(v=>v.part==="second.int")!;
    if(right.opacity>0)assert.ok(Math.max(...left.map(v=>v.x))<right.x);
    const joint=poses.find(v=>v.part==="join")!;
    if(joint.y>-.2)assert.ok(Math.max(...left.map(v=>v.x))<joint.x&&joint.x<right.x);
  }
  const step=integralSteps.steps[0]!;
  assert.throws(()=>compileProof({...integralSteps,steps:[{...step,notation:row(part("x","x"),part("x","x"))},
    ...integralSteps.steps.slice(1)]}),/local name/);
  assert.throws(()=>compileProof({...integralSteps,moves:[{ms:100},...integralSteps.moves.slice(1)]}),/origin/);
});
