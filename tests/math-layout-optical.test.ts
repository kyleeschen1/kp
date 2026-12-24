import test from "node:test";
import assert from "node:assert/strict";
import {opticalFamily,type Variation} from "../src/experiments/math-layout/studies/optical-forms.ts";
import {lookup} from "../src/experiments/math-layout/face/math-face.ts";
import {outline} from "../src/experiments/math-layout/face/outlines.ts";
import {degreeFlight,opticalPowers} from "../src/experiments/math-layout/studies/optical-motion.ts";
import {families,topology} from "../src/experiments/math-layout/studies/optical-audit.ts";

type Shape=ReturnType<ReturnType<typeof opticalFamily>["sample"]>["shape"];
type Point={x:number;y:number};
const turn=(a:Point,b:Point,p:Point)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
function inspect(shape:Shape,label:string){
  const edges:{a:Point;b:Point;left:number;right:number}[]=[];
  const areas=shape.map(loop=>{
    let area=0;
    for(const {a,b,c,d} of loop){
      let last=a;
      for(let i=1;i<=12;i++){
        const t=i/12,u=1-t;
        const f=(k:keyof Point)=>u**3*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t**3*d[k];
        const p={x:f("x"),y:f("y")};
        area+=last.x*p.y-last.y*p.x;
        edges.push({a:last,b:p,left:Math.min(last.x,p.x),right:Math.max(last.x,p.x)});
        last=p;
      }
    }
    return area/2;
  });
  edges.sort((a,b)=>a.left-b.left);
  for(const [i,{a,b,right}] of edges.entries()){
    for(let j=i+1;j<edges.length&&edges[j]!.left<=right;j++){
      const {a:c,b:d}=edges[j]!;
      if(turn(a,b,c)*turn(a,b,d)<0&&turn(c,d,a)*turn(c,d,b)<0)
        assert.fail(label+" crossing "+JSON.stringify({a,b,c,d}));
    }
  }
  assert.ok(areas[0]!>0&&areas.slice(1).every(v=>v<0));
  return areas.reduce((a,b)=>a+b,0);
}

test("registered shapes stay simple, respect counters and gain real ink with weight",()=>{
  for(const s of "xo2"){
    const f=opticalFamily(s);
    for(const level of [0,1,2] as const){
      const form=lookup(s,s,level);
      assert.equal(f.sample(level).d,outline(form.id,s));
      assert.equal(f.sample(level).advance,form.width);
    }
    // Width and slant are positive-determinant affine changes of each
    // whole master. Check them at their opposite extrema too.
    for(let i=0;i<=100;i++){
      let previous=0;
      for(const weight of [-5,0,4,8]){
        const pose=f.sample(i/50,{weight,width:.85,slant:-.16});
        const area=inspect(pose.shape,[s,i,weight].join(" "));
        assert.ok(area>previous);
        previous=area;
        if(i%10===0)inspect(f.sample(i/50,{weight,width:1.15,slant:.16}).shape,s);
      }
    }
  }
});
test("unregistered commands and unsupported axis ranges never interpolate",()=>{
  for(const s of ["j","Q","3","xy","__proto__"])assert.throws(()=>opticalFamily(s),/registered/);
  for(const level of [-1,NaN,2.5])assert.throws(()=>opticalFamily("x").sample(level));
  for(const bad of [{weight:-6},{weight:9},{slant:.2},{width:.8},{weight:NaN}] satisfies Partial<Variation>[])
    assert.throws(()=>opticalFamily("o").sample(.1,{weight:0,width:1,slant:0,...bad}));
});
test("every extracted base is audited, with shape matching separate from registration",()=>{
  const rows=families();
  assert.equal(new Set(rows.map(r=>r.key)).size,246);
  assert.equal(rows.filter(r=>r.ids.length===3).length,186);
  assert.equal(rows.filter(r=>r.role==="Variable"&&r.ids.length===3).length,77);
  assert.equal(rows.filter(r=>r.matches).length,21);
  assert.equal(rows.filter(r=>r.mapped).length,3);
  assert.deepEqual(topology(Uint8Array.of(1,1,1,1,0,1,1,1,1),3,3),{bodies:1,holes:1});
  assert.deepEqual(topology(Uint8Array.of(1,0,0,0,1,0,0,0,1),3,3),{bodies:1,holes:0});
  assert.throws(()=>topology(Uint8Array.of(1),2,1));
});
test("three optical slots and the exponent copy have single owners and exact native landings",()=>{
  const degrees=degreeFlight(),powers=opticalPowers();
  const at=(key:string)=>degrees.tracks.findIndex(track=>track.part===key);
  const m=degrees.sample(.655);
  assert.equal(degrees.sample(0).positions[at("coefficient")]!.opacity,0);
  assert.ok(m.level>0&&m.level<1);
  assert.equal(m.positions[at("coefficient")]!.opacity,1);
  for(let i=1000;i>=0;i--){
    const p=i/1000;
    const f=degrees.sample(p),x=powers.sample(p);
    assert.equal(f.positions[at("power")]!.opacity,1);
    assert.ok(f.positions.every(m=>m.size>0&&m.opacity>=0&&m.opacity<=1));
    assert.ok(Math.abs(x.marks[2]!.x-x.marks[1]!.x-x.marks[1]!.advance)<1e-9);
    if(i===0||i===1000){
      const station=degrees.plan.states[i?1:0]!;
      const letters=f.positions.filter(m=>m.opacity>0);
      assert.equal(letters.length,station.marks.size);
      f.positions.forEach(({x,y,size,opacity},j)=>{
        if(!opacity)return;
        const end=station.marks.get(degrees.tracks[j]!.key)!.mark;
        assert.ok(Math.abs(x-end.x)+Math.abs(y-end.y)+Math.abs(size-end.size)<1e-9);
      });
      const target=i?degrees.end:degrees.m;
      assert.equal(f.d,outline(target.glyph.id,"degree"));
      assert.equal(f.advance,target.glyph.width*target.size);
      assert.ok(Math.abs(x.width-(i?powers.b:powers.a).width)<1e-9);
    }
  }
  assert.deepEqual(degrees.sample(.655),m);
  assert.deepEqual(powers.sample(1).marks.map(v=>v.advance),[.572,.4536,.396]);
  assert.throws(()=>degrees.sample(-.1));
});
