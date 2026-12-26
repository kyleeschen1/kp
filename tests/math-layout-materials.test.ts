import test from "node:test";
import assert from "node:assert/strict";
import {area,pigments,regions,selection} from "../src/experiments/math-layout/materials/model.ts";
import {saddle} from "../src/experiments/math-layout/materials/surface.ts";
import {SECTION_IDS} from "../src/animation-player/section-model.ts";

test("the strips and corner partition the enlarged rectangle without overlapping",()=>{
  const {u,v,du,dv}=area;
  const pieces=regions();
  assert.deepEqual(pieces.map(p=>p.w*p.h),[u*v,u*dv,v*du,du*dv]);
  assert.equal(pieces.reduce((sum,p)=>sum+p.w*p.h,0),(u+du)*(v+dv));
  for(const p of pieces)for(const q of pieces){
    if(p===q)continue;
    assert.ok(p.x+p.w<=q.x||q.x+q.w<=p.x||p.y+p.h<=q.y||q.y+q.h<=p.y);
  }
});
test("rest is unlit and direct links admit only known pigments and effects",()=>{
  const from=(s:string)=>selection(new URLSearchParams(s));
  const initial=from("");
  assert.deepEqual(initial,{field:"both",state:"rest",effects:[],ink:undefined});
  assert.deepEqual(from("ink=__proto__&field=all&state=invalid&glow=0"),initial);
  for(const ink of Object.keys(pigments)){
    assert.deepEqual(from("field=charcoal&state=recede&shadow=1&ink="+ink),
      {field:"charcoal",state:"recede",effects:["shadow"],ink});
  }
});
test("the saddle section follows a complete mesh row on the paired surface",()=>{
  const drawing=saddle();
  assert.ok(drawing.includes(SECTION_IDS.curve)&&drawing.includes(SECTION_IDS.surface));
  const [mesh,section]=drawing.split('class="subject cut"');
  const points=section!.split('d="M')[1]!.split('"')[0]!.split("L");
  assert.ok(points.length>2);
  for(const p of points)assert.ok(mesh!.includes(p));
  assert.doesNotMatch(drawing,/NaN|Infinity|undefined/);
});
