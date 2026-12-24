import {strict as assert} from "node:assert";
import test from "node:test";
import {input,frame,trace,extract} from "../src/experiments/math-layout/night/heap-trace.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout.ts";

test("one extraction fixes 9, counts only values and sifts 3 below 8",()=>{
  assert.deepEqual(trace.map(s=>s.event),["heap","exchange","shrink","siblings","parent","sift"]);
  assert.deepEqual(trace.map(s=>s.count),[0,0,0,1,2,2]);
  assert.deepEqual(trace.map(s=>s.active),[5,5,4,4,4,4]);
  assert.deepEqual(trace.filter(s=>s.compared.length).map(s=>s.compared.map(t=>t.value)),[[8,5],[8,3]]);
  assert.deepEqual(trace.at(-1)!.order.map(t=>t.value),[8,5,3,2,9]);
  for(const state of trace){
    assert.equal(new Set(state.order).size,5);
    assert.ok(state.order.every(t=>input.includes(t)));
    if(state.active===4)assert.equal(state.order[4],input[0]);
  }
  assert.deepEqual(frame(.5).state.compared,trace[3]!.compared);
  assert.deepEqual(frame(.7).state.compared,trace[4]!.compared);
});
test("both heap readings preserve the selected item without collisions during swaps",()=>{
  for(let tick=0;tick<=1000;tick++){
    const step=frame(tick/1000);
    for(const view of ["tree","array"] as const){
      const points=input.map(item=>step.placement(view,item));
      for(const [i,a] of points.entries()){
        const b=step.placement(view==="tree"?"array":"tree",input[i]!);
        assert.equal(a.output,b.output);
        assert.equal(a.before,b.before);
        assert.equal(a.after,b.after);
        for(const c of points.slice(i+1)){
          assert.ok(Math.hypot(c.x-a.x,c.y-a.y)>54,view+" "+tick+" "+i);
        }
      }
    }
  }
  assert.throws(()=>frame(2),LayoutGap);
  assert.throws(()=>frame(1).placement("tree",{id:"other",value:8}),LayoutGap);
});
test("duplicate keys preserve input identity and a deeper sift excludes the output",()=>{
  const equal=input.map(t=>({...t,value:5}));
  const end=extract(equal).at(-1)!;
  assert.equal(end.order[4],equal[0]);
  assert.equal(end.order[0],equal[4]);
  const deeper=input.map((t,i)=>({...t,value:[9,8,5,4,1][i]!}));
  const last=extract(deeper).at(-1)!;
  assert.deepEqual(last.order.map(t=>t.value),[8,4,5,1,9]);
  assert.equal(last.count,3);
  assert.throws(()=>extract(input.slice().reverse()),LayoutGap);
  assert.throws(()=>extract(input.map(t=>({...t,id:"same"}))),LayoutGap);
});
