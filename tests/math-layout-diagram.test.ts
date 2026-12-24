import test from "node:test";
import assert from "node:assert/strict";
import {cardPaths,drawing,laws,progressOn,tracer} from "../src/experiments/math-layout/studies/diagram-model.ts";
import {routes} from "../src/experiments/math-layout/night/square-model.ts";

test("agreement at a point differs from equality of both composed maps",()=>{
  for(const m of [2,3] as const)for(let t=-100;t<=100;t++){
    const law=laws(m,t),r=routes(m,t);
    assert.equal(law.equal,m===2);
    assert.equal(law.coincide,m===2||t===-1);
    assert.equal(r.upper.end,2*t+2);
    assert.equal(r.lower.end,m*(t+1));
    assert.equal(law.paths[1]!.arrows[1]!.title,"k(t) = "+m+"t");
  }
});
test("each route attaches to the current disks and has a traversable arrow definition",()=>{
  for(const chart of ["cards","maps"] as const){
    const paths=chart==="cards"?cardPaths():laws(2,2).paths;
    const all=paths.flatMap(p=>p.arrows);
    for(const path of paths){
      path.arrows.forEach((a,i)=>assert.equal(progressOn(path,(i+.5)/path.arrows.length).arrow,a));
      assert.equal(progressOn(path,1).fraction,1);
      const complete=drawing(chart,.75);
      for(let i=1;i<path.arrows.length;i++){
        const q=i/path.arrows.length;
        const left=tracer(complete,progressOn(path,q-1e-8))!;
        const right=tracer(complete,progressOn(path,q+1e-8))!;
        assert(Math.hypot(left.x-right.x,left.y-right.y)<.001);
      }
      assert.throws(()=>progressOn(path,NaN));
    }
    for(let i=0;i<=1000;i++){
      const {vertices,wires}=drawing(chart,i/1000);
      for(const {id,tail,tip} of wires){
        const a=all.find(a=>a.id===id)!;
        for(const [key,at] of [[a.from,tail],[a.to,tip]] as const){
          const v=vertices.find(v=>v.id===key)!;
          assert(v.r>0);
          assert(Math.abs(Math.hypot(v.x-at.x,v.y-at.y)-v.r)<1e-8);
        }
      }
    }
    assert.throws(()=>drawing(chart,1.01));
  }
  assert.equal(drawing("cards",.75).wires.length,8);
  assert.equal(drawing("cards",.75,true).gap,"BE");
});
