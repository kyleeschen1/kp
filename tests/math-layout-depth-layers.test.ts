import {strict as assert} from "node:assert";
import test from "node:test";
import {tex} from "../src/experiments/math-layout/cases.ts";
import {depthPlan,depthPose,paintRole} from "../src/experiments/math-layout/studies/depth-model.ts";

test("each base owns exactly its descendants and each piece has one physical layer",()=>{
  for(const example of ["inside","outside","root"] as const){
    const plan=depthPlan(example);
    const frame=depthPose(plan,1,-6,"lift");
    assert.equal(new Set(frame.layers.flatMap(l=>l.marks)).size,plan.box.marks.length);
    for(const piece of plan.box.marks){
      const owners=frame.layers.filter(l=>l.marks.includes(piece));
      assert.equal(owners.length,1);
      assert.equal(owners[0]!.z>0,piece.roles.includes("base"));
    }
    assert.equal(plan.box.marks.filter(m=>m.roles.includes("base")).map(m=>m.symbol).join(""),
      example==="root"?"(x+1)":example==="outside"?"(∑jxj)":"xj");
    assert.equal(plan.box.marks.filter(m=>paintRole(m,"base",true).identityFamily==="blue").length,2);
    assert.equal(frame.layers.find(l=>l.id==="exponent")!.z,0);
  }
  assert.equal(tex(depthPlan("root").formula),String.raw`\sqrt{\frac{\left(x+1\right)^{2}}{a+b}}`);
  assert.equal((2+3)**2,25);
  assert.equal(2**2+3**2,13);
});
test("depth has a flat inverse, a clear default path and reported occlusion at extreme turns",()=>{
  for(const example of ["inside","outside","root"] as const){
    const plan=depthPlan(example);
    for(const mode of ["spread","lift"] as const){
      for(let k=0;k<=100;k++){
        const pose=depthPose(plan,k/100,-6,mode);
        assert.equal(pose.risk,false);
        for(const e of pose.edges){
          const layer=pose.layers.find(l=>l.id===e.from)!;
          assert.deepEqual(layer.project(e.start.localX,e.start.localY),e.start);
        }
      }
      assert.deepEqual(depthPose(plan,0,-6,mode).edges,depthPose(plan,1,42,"flat").edges);
      // In the second reading the lifted term passes the exponent and
      // clears it again at full separation. The endpoint alone misses it.
      assert.equal(depthPose(plan,example==="inside"?.55:1,42,mode).risk,true);
      if(example==="inside")assert.equal(depthPose(plan,1,42,mode).risk,false);
      const flat=depthPose(plan,1,42,"flat");
      assert.equal(flat.layers.every(l=>!l.z),true);
      assert.equal(flat.edges.some(e=>e.visible),false);
    }
    assert.throws(()=>depthPose(plan,1,43,"flat"));
  }
});
