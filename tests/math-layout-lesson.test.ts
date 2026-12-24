import { test } from "node:test";
import assert from "node:assert/strict";
import { allSteps,checkLesson,required,shift,suggested,type Step } from "../src/experiments/math-layout/course/lesson.ts";
import { bookFrom } from "../src/experiments/math-layout/course/lesson-pages.ts";
import { available,levelFrom,levels } from "../src/experiments/math-layout/course/levels.ts";
import { free } from "../src/experiments/math-layout/course/orbit.ts";
import { forced } from "../src/experiments/math-layout/course/forced.ts";

test("each reachable goal has an irreducible route for the chosen background",()=>{
  for(const key of Object.keys(levels)){
    const level=levelFrom(key);
    const reachable:Step[]=[...available(levels[level].knows).steps,"loss","drive","modes"];
    for(const goal of allSteps){
      const source=suggested(goal,level);
      if(!reachable.includes(goal)){assert.throws(()=>checkLesson(source),/assumes/);continue;}
      const checked=checkLesson(source);
      assert.deepEqual(checked.steps,required(goal,level));
      assert.equal(checked.steps.at(-1),goal);
      for(const id of checked.steps)assert.throws(()=>checkLesson({...source,steps:checked.steps.filter(s=>s!==id)}),/Include|Add/);
    }
  }
});
test("the same teaching objects support omission, order changes and useful diagnostics",()=>{
  const base=suggested();
  assert.ok(!base.steps.includes("energy"));
  const custom=shift([...base.steps,"energy"],"energy",-1);
  const checked=checkLesson({...base,steps:custom});
  const book=bookFrom(checked);
  custom.splice(0);
  assert.notEqual(checked.steps.length,0);
  assert.deepEqual(book.pages.map(p=>p.id),checked.steps);
  assert.equal(book.pages.at(-2)?.value(.75),free(checked.release).at(.75).kinetic);
  assert.match(book.pages.at(-2)!.math,/data-symbol="E"/);
  assert.throws(()=>checkLesson({...base,steps:shift(base.steps,"force",-1)}),/Move.*direction.*minus/);
  assert.throws(()=>checkLesson({...base,steps:[...base.steps,"rate"]}),/one copy/);
  assert.throws(()=>checkLesson({...base,at:.5}),/integer/);
  assert.throws(()=>checkLesson({...base,release:{...base.release,startM:0}}),/motion/);
  assert.throws(()=>checkLesson({...base,release:{...base.release,startM:.01}}),/increments/);
  assert.throws(()=>shift(base.steps,"energy",1),/sequence/);
});
test("a generated experiment and its live link agree on release, force and background",()=>{
  const plan=suggested("drive","engineering");
  const page=bookFrom(plan).pages.at(-1)!;
  const url=new URLSearchParams(page.link);
  for(const [key,v] of Object.entries(plan.release))assert.equal(url.get(key),String(v));
  assert.equal(url.get("level"),"engineering");assert.equal(url.get("view"),"drive");
  const law=forced(plan.release,Number(url.get("zeta")),Number(url.get("ratio")),Number(url.get("strength")));
  assert.ok(law.resonant);
  for(const t of [0,1,3,5.22,8])assert.equal(page.value(t),law.at(t).x);
});
