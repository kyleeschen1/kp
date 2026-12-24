import {test} from "node:test";
import {strict as assert} from "node:assert";
import {accumulate} from "../src/experiments/math-layout/night/net-force.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";

test("four prerequisite routes project one impulse and preserve signed area across all subdivisions",()=>{
  for(const vectors of [false,true])for(const calculus of [false,true])for(const split of [false,true]){
    const route={vectors,calculus};
    for(const time of [0,.01,.5,.76,1,1.001,1.22,1.75,2,2.5,2.999,3]){
      const state=accumulate(time,route,split);
      assert.equal(state.requirements.includes("definite integral"),calculus);
      assert.equal(state.requirements.includes("vector addition"),vectors);
      assert.equal(state.pieces.length,split?12:2);
      assert.equal(state.x,2*Math.min(time,1));
      assert.ok(Math.abs(state.pieces.reduce((n,p)=>n+p.duration*p.x,0)-state.x)<1e-9);
      if(state.kind==="vector"){
        assert.equal(state.y,3*Math.max(time-1,0));
        assert.ok(Math.abs(state.pieces.reduce((n,p)=>n+p.duration*p.y!,0)-state.y)<1e-9);
      }else{
        assert.equal("y" in state,false);
        assert.ok(state.pieces.every(q=>!("y" in q)));
        assert.ok(state.terms.every(q=>!("y" in q)));
      }
    }
    for(const t of [-.01,3.01,NaN])assert.throws(()=>accumulate(t,route,split),LayoutGap);
  }
});
