import test from "node:test";
import assert from "node:assert/strict";
import {angle,fromPointer,initial,looseEnd,mirror,narrowWave,plates,powers,radian,readAngle,wave,weave} from "../src/experiments/math-layout/circle/model.ts";
import {strokes,xy} from "../src/experiments/math-layout/circle/paths.ts";

function near(x:number,y:number){
  assert.ok(Math.abs(x-y)<1e-10,`${x} should equal ${y}`);
}

test("one turn reaches all four quadrants and both equal-height projections",()=>{
  for(const d of [0,1,35,radian,89.99,90,137,180,222,269,270,311,359.9,360]){
    const a=angle(d),t=d*Math.PI/180;
    near(a.x,Math.cos(t));near(a.y,Math.sin(t));
    near(angle(mirror(d)).y,a.y);near(angle(mirror(d)).x,-a.x);
    assert.equal(fromPointer("shadows",a.x,-a.y),undefined);
    near(fromPointer("shadows",a.x*207,-a.y*207)!,d===360?0:d);
    for(const id of plates)for(const path of Object.values(strokes(id,a)))
      assert.doesNotMatch(path,/NaN|undefined|Infinity/);
    for(const chart of [wave,narrowWave]){
      const x=chart.x+chart.length*d/360;
      near(fromPointer("wave",x,0,chart)!,d);
      const trace=strokes("wave",a,false,chart)["trace"];
      assert.ok(trace?.endsWith(xy(x,-a.y*chart.radius)));
    }
  }
  for(const d of [-.1,361,NaN,Infinity])assert.throws(()=>angle(d));
  for(const s of ["","null","NaN","361","-1",null])assert.equal(readAngle(s),initial);
  assert.equal(readAngle("0"),0);
  assert.equal(readAngle("360"),360);
});

test("the unwound tangent plus the arc stays one radius long",()=>{
  for(let i=0;i<=100;i++){
    const a=angle(radian*i/100),tip=looseEnd(a);
    const dx=tip.x-a.x,dy=tip.y-a.y;
    near(Math.hypot(dx,dy)+a.radians,1);
    near(dx*a.x+dy*a.y,0);
  }
});

test("consecutive complex powers close on their first return and form the intended star",()=>{
  for(const [d,period] of [[0,1],[360,1],[90,4],[120,3],[144,5],[72,5],[137,null]] as const){
    const {points,period:actual}=powers(angle(d));
    assert.equal(actual,period);
    assert.equal(points.length,(period??90)+1);
    points.forEach(({x,y},i)=>{
      near(x,Math.cos(i*d*Math.PI/180));
      near(y,Math.sin(i*d*Math.PI/180));
    });
  }
  for(const from of [0,51,137,201.5,360]){
    assert.deepEqual(weave(from,144,1),{degrees:144,steps:5});
    for(const t of [0,.13,.3,.4,.5,.6,.7,.8,1]){
      const {degrees,steps}=weave(from,144,t);
      if(degrees!==from&&degrees!==144)assert.equal(steps,1);
      const path=strokes("powers",angle(degrees),false,wave,steps)["lace"]!;
      assert.equal(path.split("L").length-1,Math.ceil(steps));
    }
  }
  assert.equal(strokes("powers",angle(144))["lace"]?.split("L").length,6);
});
