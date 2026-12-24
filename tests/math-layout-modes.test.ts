import { test } from "node:test";
import assert from "node:assert/strict";
import { coupled,selection } from "../src/experiments/math-layout/course/coupled.ts";
import { free,standard } from "../src/experiments/math-layout/course/orbit.ts";
import { decimal } from "../src/experiments/math-layout/course/spring-run.ts";

function close(v:number,w:number,tolerance=1e-10){assert.ok(Math.abs(v-w)<tolerance,`${v} versus ${w}`);}

test("a released pair recovers both initial conditions and every projected state",()=>{
  for(const bridge of [0,.25,4,10])for(const massKg of [.5,1,3]){
    const s={...standard,massKg,startM:.25,speedMPerS:-.4};
    const r=coupled(s,bridge,-.35,.8),start=r.at(0);
    close(start.left.x,s.startM);close(start.right.x,-.35);
    close(start.left.v,s.speedMPerS);close(start.right.v,.8);
    for(let i=0;i<=240;i++){
      const t=i/30,f=r.at(t),a=r.at(t,"same"),b=r.at(t,"opposite");
      close(f.total,start.total);close(f.total,a.total+b.total);
      close(a.shared,0);close(a.left.x,a.right.x);close(b.left.x,-b.right.x);
      close(f.left.coupling,-f.right.coupling);
      close(f.left.coupling,bridge*(f.right.x-f.left.x));
      for(const key of ["left","right"] as const){
        assert.ok(Math.abs(f[key].x)<=r.range);
        for(const q of ["x","v","a"] as const)close(f[key][q],a[key][q]+b[key][q]);
        if(i>0&&i<240)close(f[key].a,(r.at(t+1e-5)[key].v-r.at(t-1e-5)[key].v)/2e-5,2e-7);
      }
      if(!bridge){
        close(f.left.x,free(s).at(t).x);
        close(f.right.x,free({...s,startM:-.35,speedMPerS:.8}).at(t).x);
      }
    }
  }
});
test("pure modes, stationary releases and the boundary at zero coupling",()=>{
  close(coupled(standard,3,.3).at(2,"opposite").total,0);
  close(coupled(standard,3,-.3).at(2,"same").total,0);
  close(coupled({...standard,startM:0},0).at(4).total,0);
  assert.throws(()=>selection("third"),/opposite/);
  for(const k of [NaN,-1,11,Infinity])assert.throws(()=>coupled(standard,k),/middle/);
  assert.throws(()=>coupled(standard,1,.65),/Initial/);
  assert.throws(()=>coupled(standard,1,0,1),/velocity/);
  for(const query of ["otherV=.01","otherV=-1","otherV=0&otherV=.5","otherV="])
    assert.throws(()=>decimal(new URLSearchParams(query),"otherV",0,-.8,.8,.05),/steps/);
});
