import test from "node:test";
import assert from "node:assert/strict";
import {tex} from "../src/experiments/math-layout/cases.ts";
import {typeset} from "../src/experiments/math-layout/face/typeset.ts";
import {extent} from "../src/experiments/math-layout/face/box.ts";
import {row} from "../src/experiments/math-layout/course/catalog.ts";
import {denominator} from "../src/experiments/math-layout/night/substitution.ts";
import {valueAt,stages} from "../src/experiments/math-layout/course/complete-square.ts";
import {applications,backlinks,bookUrl,compatibility,complete,near,opening,passage,passages,readAt,reason,reference,roles}
  from "../src/experiments/math-layout/studies/square-links.ts";

test("two editions, two books, a table and a problem all carry the chosen binding into one reason",()=>{
  const {marks}=typeset(reason.forms[1][1]);
  const inside=marks.filter(m=>m.id.includes(".base.inside."));
  assert.ok(inside.some(m=>m.symbol==="fraction bar"));
  const fraction=extent(inside);
  for(const symbol of ["(",")"]){
    const fence=extent(marks.filter(m=>m.symbol===symbol));
    assert.ok(fence.top<fraction.top&&fence.bottom>fraction.bottom);
  }
  const edges=backlinks(reason.revision);
  assert.equal(edges.length,8);
  assert.equal(new Set(edges.map(e=>e.from)).size,8);
  for(const p of passages){
    const {h,outside,original,grouped,forms}=complete(p);
    assert.ok(edges.some(e=>e.from===p.edition&&e.to===reason.id));
    assert.equal(reference(p).binding.x,p.variable);
    assert.equal(reference(p).binding.b,2*h);
    assert.equal(outside+h*h,p.c);
    for(const role of roles){
      for(const show of ["passage","reason"]){
        const point=readAt(p.edition,role,show);
        assert.deepEqual(opening(new URLSearchParams(bookUrl(point))),point);
      }
      for(const [,form] of forms)assert.ok(typeset(form).marks.some(m=>m.roles.includes(role)));
    }
    for(const n of [-40,-3,-2,-1,0,1,2,10,35]){
      const x=n/2;
      const value=x*x+p.b*x+p.c;
      assert.equal(value,(x+h)**2+outside);
      if(p.edition==="roots.2")assert.equal(value,valueAt(stages[0]!.left,x));
      if(p.use==="integral"){
        assert.equal(value,denominator.q(x));
        const primitive=(t:number)=>Math.atan((t+1)/2)/2;
        assert.ok(Math.abs((primitive(x+1e-5)-primitive(x-1e-5))/2e-5-1/value)<1e-8);
      }
    }
    if(p.use==="problem"){
      const front=row(original,"=",grouped,"+⋯");
      assert.ok(typeset(front).marks.length);
      assert.ok(tex(front).endsWith("+⋯"));
    }
  }
  assert.equal(complete(passage("roots.2")).outside,-4);
  assert.equal(complete(passage("roots.1")).outside,-1);
  assert.throws(()=>readAt("roots.0","linear","passage"),/edition/);
  assert.throws(()=>readAt("roots.1","variable","passage"),/coefficient/);
  assert.throws(()=>readAt("roots.1","linear","passage","complete.0"),/revision/);
  assert.throws(()=>complete({...passage("roots.1"),b:Infinity}),/bounded/);
});

test("a shared algebraic identity alone licenses none of the three model conclusions",()=>{
  for(const [i,p] of applications.entries()){
    assert.equal(compatibility(p).kind,"linked");
    const rejected={...p,use:near[i]!};
    assert.deepEqual(complete(rejected),complete(p));
    assert.equal(compatibility(rejected).kind,"gap");
    assert.throws(()=>reference(rejected),/Gaussian|xy term|feasible set/);
  }
  const conic=passage("conic.1"),minimum=passage("minimum.1");
  assert.equal(compatibility({...conic,c:11}).kind,"gap");
  assert.equal(compatibility({...minimum,use:{kind:"optimization",lower:null,objective:"maximum"}}).kind,"gap");
  assert.equal(compatibility({...minimum,use:{kind:"optimization",lower:4,objective:"minimum"}}).kind,"linked");
  assert.equal(compatibility({...passage("integrals.1"),c:1}).kind,"gap");
  assert.equal(compatibility({...passage("roots.2"),c:9}).kind,"gap");
});
