import assert from "node:assert/strict";
import test from "node:test";
import {geometry,height,initial,input,options,read} from "../src/experiments/math-layout/lines/model.ts";

test("the marked reading lies on the exact quadratic with equal horizontal and vertical units",()=>{
  const {o,mark,point,curve}=geometry();
  assert.deepEqual([input,height],[2,2]);
  assert.equal(point(1,0).x-o.x,o.y-point(0,1).y);
  const [x0,y0,cx,cy,x1,y1]=curve.slice(1).split(/[Q ]/).map(Number);
  for(let k=0;k<=64;k++){
    const t=k/64,u=1-t;
    const x=u*u*x0!+2*t*u*cx!+t*t*x1!;
    const y=u*u*y0!+2*t*u*cy!+t*t*y1!;
    const v=(x-o.x)/(point(1,0).x-o.x);
    assert.ok(Math.abs(y-point(v,v*v/2).y)<1e-9);
    if(v===input)assert.ok(Math.hypot(x-mark.x,y-mark.y)<1e-9);
  }
  assert.deepEqual(point(input,height),mark);
});

test("independent graph controls restore without admitting unknown style values",()=>{
  assert.deepEqual(read(new URLSearchParams("ink=red&detail=other&stroke=-1")),initial);
  for(const [key,values] of Object.entries(options)){
    for(const value of values)assert.deepEqual(read(new URLSearchParams({[key]:value})),{...initial,[key]:value});
  }
  const params=new URLSearchParams("field=charcoal&numbers=upright&detail=reference&lines=previous&stroke=none&ink=aged");
  assert.deepEqual(read(params),Object.fromEntries(params));
});
