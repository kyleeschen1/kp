import test from "node:test";
import { strict as assert } from "node:assert";
import { free, keys, controls, horizon, setMeasurement, standard, validSetting }
  from "../src/experiments/math-layout/course/orbit.ts";

const near=(a:number,b:number,tolerance=1e-10)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} vs ${b}`);

test("a release, a push and equilibrium give the expected quarter-cycle and full return",()=>{
  const release=free(standard);
  near(release.period,Math.PI);
  near(release.at(0).x,.3);near(release.at(0).a,-1.2);
  near(release.at(Math.PI/4).x,0);near(release.at(Math.PI/4).v,-.6);
  near(release.at(Math.PI/2).x,-.3);near(release.at(Math.PI).x,.3);
  near(release.initial.total,.18);
  const pushed=free({...standard,startM:0,speedMPerS:-.6});
  near(pushed.at(Math.PI/4).x,-.3);
  const still=free({...standard,startM:0});
  for(const t of [0,.2,1,4,horizon])near(still.at(t).total,0);
  near(free({...standard,massKg:2}).period,Math.SQRT2*release.period);
  near(free({...standard,rateNPerM:16}).period,release.period/2);
});

test("all control corners conserve energy and solve the initial value problem even after reversal",()=>{
  for(const massKg of [.5,1,3])for(const rateNPerM of [2,4,16])
    for(const startM of [-.5,0,.5])for(const speedMPerS of [-.8,0,.8]){
      const s={massKg,rateNPerM,startM,speedMPerS};
      const m=free(s);
      const release=m.at(0);
      near(m.at(m.period).x,startM);near(m.at(m.period).v,speedMPerS);
      s.startM=999;
      for(let i=1;i<81;i++){
        const t=horizon*i/81, state=m.at(t), h=1e-5;
        const before=m.at(t-h),after=m.at(t+h);
        near(state.total,release.total);
        near(state.a,(after.v-before.v)/(2*h),1e-7);
        near(state.v,(after.x-before.x)/(2*h),1e-7);
        near(massKg*state.a,-rateNPerM*state.x);
        assert.ok(Math.abs(state.x)<=m.amplitude+1e-12);
        assert.deepEqual(state,m.at(t));
      }
    }
});

test("rejected values name the parameter or time and preserve the last legal assignment",()=>{
  for(const k of keys) {
    const {min,max,unit}=controls[k];
    for(const v of [NaN,Infinity,min-.01,max+.01])assert.throws(()=>free({...standard,[k]:v}),{path:k});
    assert.throws(()=>validSetting(k,min,"other"),{path:k});
    assert.equal(validSetting(k,max,unit),max);
  }
  const changed=setMeasurement(standard,{key:"massKg",value:2,unit:"kg"});
  assert.equal(standard.massKg,1);
  assert.equal(changed.massKg,2);
  for(const t of [NaN,-1e-9,Infinity,horizon+1e-9])assert.throws(()=>free(changed).at(t),{path:"time"});
});
