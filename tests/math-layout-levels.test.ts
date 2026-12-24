import test from "node:test";
import { strict as assert } from "node:assert";
import { compileExpression } from "../src/math/expression.ts";
import { fromSolution,relations,scope,formula,symbolFor } from "../src/experiments/math-layout/course/spring-math.ts";
import { levels,available,levelFrom,sectionOrder } from "../src/experiments/math-layout/course/levels.ts";
import { prepareFree } from "../src/experiments/math-layout/course/spring-run.ts";
import { standard } from "../src/experiments/math-layout/course/orbit.ts";

test("the motion, symbolic derivatives and every equation agree for release with and without a push",()=>{
  const lawChecks=Object.values(relations).map(({left,right})=>({left,read:compileExpression(right)}));
  for(const s of [standard,{...standard,startM:-.5,rateNPerM:13,massKg:.75,speedMPerS:.55}]){
    const run=prepareFree(s);
    for(const frame of run.points){
      const values=scope(run,frame);
      for(const c of lawChecks)assert.ok(Math.abs(values[c.left]-c.read(values))<1e-9);
      assert.ok(Math.abs(frame.v-fromSolution.velocity(values))<1e-9);
      assert.ok(Math.abs(frame.a-fromSolution.acceleration(values))<1e-9);
    }
  }
  assert.match(formula("solution"),/msub/);
  assert.match(formula("frequency"),/msqrt/);
  assert.throws(()=>symbolFor("toString"));
});

test("prerequisites license only interpretations whose dependencies are available",()=>{
  assert.deepEqual(available(levels.observe.knows).steps,["observe"]);
  assert.deepEqual(available(levels.energy.knows).steps,["observe","force","energy"]);
  assert.deepEqual(available(levels.equation.knows).steps,sectionOrder);
  assert.deepEqual(available(["ode","trig","calculus"]).steps,[]);
  assert.ok(available(levels.calculus.knows).missing.get("solution")!.includes("sine and cosine"));
  assert.throws(()=>levelFrom("__proto__"));
});
