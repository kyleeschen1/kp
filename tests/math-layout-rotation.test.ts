import test from "node:test";
import assert from "node:assert/strict";
import {turn,coordinates,scene} from "../src/experiments/math-layout/rotation/model.ts";
import {rotationPage} from "../src/experiments/math-layout/rotation/page.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";

test("rotation rows and complex multiplication agree through the turn and at both axes",()=>{
  for(const [x,y] of [[1,0],[0,1],[2,-3],[-4,5],[0,0]] as const){
    for(let d=0;d<=90;d+=.5){
      const {point,complex}=turn(d,x,y);
      assert.ok(Math.abs(point.x-complex.real)<1e-12&&Math.abs(point.y-complex.imaginary)<1e-12);
      assert.ok(Math.abs(Math.hypot(point.x,point.y)-Math.hypot(x,y))<1e-12);
      if(d===90)assert.ok(Math.abs(point.x+y)<1e-12&&Math.abs(point.y-x)<1e-12);
    }
  }
  assert.deepEqual(coordinates(turn(45)),{degrees:"45°",x:"0.707",y:"0.707",z:"0.707 + 0.707i"});
  assert.equal(coordinates(turn(90,-1,2)).z,"−2 − i");
  for(const d of [-1,91,NaN,Infinity])assert.throws(()=>turn(d),LayoutGap);
});

test("only the turn passage changes the angle, and direct entry is path independent",()=>{
  for(const id of ["question","start","column"] as const)assert.deepEqual(scene(id,0),scene(id,1));
  const mid=scene("turn",.5);
  assert.equal(coordinates(scene("compare",0).state).z,"i");
  assert.deepEqual(scene("turn",.5),mid);
  assert.deepEqual(mid.state,turn(45));
  assert.throws(()=>scene("turn",NaN),LayoutGap);
  const html=rotationPage();
  assert.match(html,/data-value="cosine"/);
  assert.match(html,/data-value="ordinate"/);
  assert.match(html,/<mtable/);
  assert.equal(html.match(/<math [^>]*display="block"/g)?.length,3);
  assert.equal(html.match(/<math [^>]*display="inline"/g)?.length,8);
  assert.doesNotMatch(html.replaceAll("<mi>θ</mi>",""),/θ/);
});
