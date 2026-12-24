import assert from "node:assert/strict";
import test from "node:test";
import { distributions,laws,observation,standardScore } from "../src/experiments/math-layout/course/distributions.ts";
import { contrast,designs,sampleA,sampleB } from "../src/experiments/math-layout/course/sampling.ts";
import { checkReference } from "../src/experiments/math-layout/course/reference.ts";

function close(a:number,b:number,eps=1e-12){
  assert.ok(Math.abs(a-b)<eps,a+" should equal "+b);
}
test("mass sums, density integrals and first two moments reproduce the printed parameters",()=>{
  checkReference(distributions);
  for(const law of laws){
    const step=law.kind==="mass"?1:.001;
    let mass=0,mu=0,variance=0;
    for(let i=step===1?0:-20000;i<=(step===1?100:80000);i++){
      const x=(step===1?i:i+.5)*step;
      if(!law.allows(x))continue;
      const p=law.value(x)*step;
      assert.ok(p>=0);
      mass+=p;mu+=x*p;variance+=p*(x-law.mean)**2;
    }
    close(mass,1,1e-7);close(mu,law.mean,1e-7);close(variance,law.variance,2e-7);
  }
});
test("a score needs spread, a supported observation and a representable subtraction",()=>{
  for(const id of ["binomial","poisson","indicator","geometric","fixed"])
    assert.equal(observation(id,3.5).kind,"outside");
  assert.equal(observation("geometric",0).kind,"outside");
  assert.equal(observation("fixed",3).kind,"constant");
  const r=observation("normal",3.5);
  assert.ok(r.kind==="scored");close(r.z,.25);
  const v=observation("binomial",3);
  assert.ok(v.kind==="scored");close(v.value,20/64);
  assert.equal(standardScore(3.5,3,2),.25);
  for(const sd of [-1,0,NaN,Infinity])assert.throws(()=>standardScore(1,2,sd),/positive/);
  assert.throws(()=>standardScore(1e308,-1e308,1),/scale/);
  assert.throws(()=>observation("normal",NaN),/finite/);
  assert.throws(()=>observation("missing",1),/model/);
});
test("changing the pairing alone changes only the matched standard error",()=>{
  checkReference(designs);
  for(const {id} of designs.rows){
    const first=contrast(id,sampleA,sampleB),other=contrast(id,sampleA,[...sampleB].reverse());
    close(first.difference,2);close(other.difference,2);
    close(first.se,Math.sqrt((id==="paired"?1.5:id==="one"?11.5:24)/5));
    close(first.t,2/first.se);
    close(other.se,id==="paired"?Math.sqrt(46.5/5):first.se);
    if(id!=="welch")close(first.df,4);
    else close(first.df,4*24**2/(12.5**2+11.5**2));
  }
  const unequal=contrast("welch",[0,2],[0,1,2]);
  close(unequal.df,32/19);
  close(unequal.t,0);
  assert.throws(()=>contrast("paired",sampleA,[1,2]),/Match/);
  assert.throws(()=>contrast("paired",[1,2],[2,3]),/positive/);
  assert.throws(()=>contrast("one",[],[1,Infinity]),/finite/);
  assert.throws(()=>contrast("other",[],sampleB),/design/);
});
