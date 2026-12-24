import {strict as assert} from "node:assert";
import test from "node:test";
import {Vector3} from "three";
import {slotPlan} from "../src/experiments/math-layout/slot-motion.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";
import {sampler} from "../src/experiments/math-layout/night/paint-sample.ts";
import {cameraAt,graph,points,radius} from "../src/experiments/math-layout/night/paint-camera.ts";
import {createGraph3DWebGLCamera} from "../src/rendering/graph-webgl-three.ts";

test("prepared factor anchors project through the real camera at every slider position",()=>{
  const plan=structuredClone(slotPlan(true));
  const sample=sampler(plan);
  for(const view of ["front","turn","edge"] as const){
    const camera=createGraph3DWebGLCamera(graph,cameraAt(view));
    camera.updateMatrixWorld(true);
    for(let tick=0;tick<=1000;tick++){
      const state=sample(tick/1000);
      const {anchors}=points(state,view);
      for(const a of anchors){
        const {x,y,z}=a.world;
        const v=new Vector3(x,z,y).project(camera);
        const {x:px,y:py}=a.position;
        const r=radius*graph.camera.scale;
        assert.ok(Math.abs((v.x+1)*graph.width/2-px)<1e-8);
        assert.ok(Math.abs((1-v.y)*graph.height/2-py)<1e-8);
        assert.ok(px>=r&&px<=graph.width-r&&py>=r&&py<=graph.height-r);
        assert.ok(v.z>=-1&&v.z<=1);
      }
    }
  }
  assert.deepEqual(points(sample(1),"edge").anchors.map(a=>a.covered),[true,false]);
  assert.deepEqual(points(sample(1),"turn").anchors.map(a=>a.covered),[false,false]);
  assert.throws(()=>sample(NaN),LayoutGap);
  assert.throws(()=>sampler({...plan,tracks:plan.tracks.filter(t=>t.role!=="copy")}),LayoutGap);
});
