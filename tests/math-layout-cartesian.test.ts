import {initialSettings,names,opticalWeight,paletteName} from "../src/experiments/math-layout/cartesian/optics.ts";
import {sectionSample,projectedSection} from "../src/experiments/math-layout/cartesian/section.ts";
import {createSaddleProjection} from "../src/animation-player/geometry.ts";
import {sectionGraph} from "../src/animation-player/section-projection.ts";
import {sectionGeometry} from "../src/animation-player/section-source.ts";
import {SECTION_ROLE} from "../src/animation-player/section-model.ts";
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

test("Paper carries a heavier pen and grade. Shared weight preserves plot geometry and explicit overrides",()=>{
  assert.equal(paletteName(null),"Paper");
  assert.equal(paletteName("unknown"),"Paper");
  const light=initialSettings("Paper"),dark=initialSettings("Graphite");
  for(const role of ["prose","math","pen","point","major","minor","axes"] as const)
    assert.ok(light[role]>dark[role]);
  for(const name of names){
    const c=initialSettings(name),thin={...c,weight:60},heavy={...c,weight:150};
    for(const k of ["prose","math","pen","point"] as const)
      assert.ok(opticalWeight(thin)[k]<opticalWeight(heavy)[k]);
    assert.deepEqual(frame(studies[0],320,thin).graph,frame(studies[0],320,heavy).graph);
    const custom=initialSettings(name,new URLSearchParams("pen=.9&weight=NaN&prose=1&math=99"));
    assert.deepEqual(custom,{...c,pen:.9,prose:1});
  }
});

test("the clipped WebGL section and SVG use one parabola, including the planar endpoint",()=>{
  const {lines}=sectionGeometry();
  assert.equal(lines.at(-1),SECTION_ROLE.curve);
  for(const y of [-3,-1.5,0,1.35,3]){
    for(const inspection of [0,.3,.6,1,.6,0]){
      const state=sectionSample(y,inspection);
      const {paths}=projectedSection(state);
      const numbers=paths.curve.match(/-?\d+\.\d+/g)!.map(Number);
      const {matrix:m}=createSaddleProjection(sectionGraph(state,420,420));
      const {surface}=state.frame;
      if(inspection===1)assert.equal(surface.kind,"absent");
      else assert.ok(surface.kind==="slab"&&surface.lower<=y&&surface.upper>=y);
      assert.equal(numbers.length,97*2);
      for(let j=0;j<97;j++){
        const x=-3+j/16,z=(x*x-y*y)/4;
        const clip=(axis:number)=>m[axis]!*x+m[axis+4]!*y+m[axis+8]!*z+m[axis+12]!;
        assert.ok(Math.abs(numbers[j*2]!-210*(1+clip(0)))<.001);
        assert.ok(Math.abs(numbers[j*2+1]!-210*(1-clip(1)))<.001);
      }
    }
    assert.deepEqual(projectedSection(sectionSample(y,1)).paths,projectedSection(sectionSample(-y,1)).paths);
  }
  assert.throws(()=>sectionSample(4,0));
  assert.throws(()=>sectionSample(1,NaN));
});
