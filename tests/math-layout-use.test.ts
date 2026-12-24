import test from "node:test";
import assert from "node:assert/strict";
import {hitInput,specimen} from "../src/experiments/math-layout/studies/sharing.ts";
import {ink} from "../src/experiments/math-layout/face/box.ts";

test("sharing an outline keeps its optical level and every occurrence intact",()=>{
  const x=specimen("expression");
  assert.equal(x.entries.size,3);
  assert.deepEqual([...x.shapes.keys()],["u1D465","u1D465.st","u1D465.sts"]);
  assert.equal(new Set([...x.shapes.values()].map(s=>s.d)).size,3);
  const proof=specimen("scene");
  const filled=[...proof.entries.values()].filter(e=>e.mark.symbol==="x");
  assert.ok(filled.length===4&&filled.every(e=>e.shape===filled[0]!.shape));
  assert.equal(new Set(filled.map(e=>e.variable)).size,4);
  for(const p of [0,.32,.5,.78,1]){
    const sample=proof.drawing.sample(p);
    for(const m of sample.filter(m=>m.opacity&&m.sx)){
      const e=proof.entries.get(m.key)!;
      const b=ink({...e.mark,x:m.x,y:m.y,size:m.sx});
      const px=(b.left+b.right)/2,py=(b.top+b.bottom)/2;
      const hits=hitInput(proof,sample,px,py,false,()=>true);
      assert.ok(hits.includes(e));
      assert.deepEqual(hitInput(proof,sample,px,py,true,()=>true),px<0?hits:[]);
      assert.deepEqual(hitInput(proof,sample,px,py,false,()=>false),[]);
    }
  }
});
