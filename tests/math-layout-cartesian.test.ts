import {test} from "node:test";
import assert from "node:assert/strict";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";
import {axes,deformation,density,marks} from "../src/experiments/math-layout/cartesian/drawing.ts";
import {controls,delta,frame,keys,settings,studies,views} from "../src/experiments/math-layout/cartesian/studies.ts";

const defaults=settings(new URLSearchParams());
const extreme=(index:2|3)=>settings(new URLSearchParams(keys.map(k=>[k,String(controls[k][index])])));
const profiles=[defaults,extreme(2),extreme(3),{...extreme(3),interval:-1}];

test("Cartesian frames preserve geometric units and keep labels ordered across densities",()=>{
  for(const s of studies)for(const width of [270,348,480])for(const c of profiles){
    const g=frame(s,width,c);
    const tag=s.id+" at "+width;
    assert.ok(g.left>0&&g.right<width&&g.top>0&&g.bottom<g.height,tag);
    const o=g.point(0,0);
    if(s.frame.scale==="equal"){
      assert.ok(Math.abs((g.point(1,0).x-o.x)-(o.y-g.point(0,1).y))<1e-8,tag);
    }
    const plain=axes(s,g,c,"axes");
    for(const mode of views){
      const {labels,marks:grid}=axes(s,g,c,mode);
      assert.deepEqual(labels,plain.labels);
      assert.equal(grid[2]!.d,plain.marks[2]!.d);
      if(mode!=="minor")assert.equal(grid[0]!.d,"");
      if(mode==="axes")assert.equal(grid[1]!.d,"");
      for(const l of labels)assert.ok(l.x>=0&&l.x<=width&&l.y>=0&&l.y<=g.height,tag);
      for(const side of ["x","y"] as const){
        const positions=labels.filter(l=>l.side===side).map(l=>l[side]);
        for(let i=1;i<positions.length;i++)assert.ok(Math.abs(positions[i]!-positions[i-1]!)>=c.label,tag);
      }
    }
    const at=(t:number)=>marks(s,g,c,t);
    const start=at(0);
    for(const t of [.5,.999999,1,.25,0]){
      const current=at(t);
      assert.deepEqual(current.map(m=>m.role),start.map(m=>m.role));
      for(const m of current)assert.doesNotMatch(m.d,/NaN|Infinity|undefined/);
    }
    assert.deepEqual(at(0),start);
  }
});

test("Cartesian limits coincide at the tangent and keep distinct open and closed endpoints at a jump",()=>{
  const secant=studies[5],g=frame(secant,320,defaults);
  assert.equal(delta(0),2);
  assert.equal(delta(1),0);
  const points=(t:number)=>marks(secant,g,defaults,t).filter(m=>m.role.startsWith("point")).map(m=>m.d);
  assert.equal(new Set(points(.99)).size,2);
  assert.equal(new Set(points(1)).size,1);
  const jump=studies[9];
  const dots=marks(jump,frame(jump,320,defaults),defaults,0).filter(m=>m.role.startsWith("point"));
  assert.deepEqual(dots.map(m=>m.role),["point open","point blue"]);
  assert.notEqual(dots[0]!.d,dots[1]!.d);
  assert.deepEqual(deformation(1,1,0),{x:1,y:1});
  assert.deepEqual(deformation(0,1,1),{x:.8,y:1.5});
  assert.deepEqual(deformation(1,0,1),{x:1,y:0});
  assert.equal(density(-1),density(1));
  assert.ok(Math.abs(density(0)-.39894228)<1e-8);
});

test("Cartesian inputs reject unusable geometry and constrain shared URLs to the controls",()=>{
  const circle=studies[0];
  const c=settings(new URLSearchParams("axes=NaN&pen=1.18&divisions=9&padding=&major=-1&minor=Infinity"));
  assert.deepEqual(c,{...defaults,pen:1.2});
  for(const width of [149,NaN,Infinity])assert.throws(()=>frame(circle,width,c),LayoutGap);
  for(const t of [-.1,NaN,1.1])assert.throws(()=>marks(circle,frame(circle,320,c),c,t),LayoutGap);
});
