import { test } from "node:test";
import assert from "node:assert/strict";
import { available,levels,levelFrom } from "../src/experiments/math-layout/course/levels.ts";
import { suggested,studies } from "../src/experiments/math-layout/course/lesson.ts";
import { free,standard } from "../src/experiments/math-layout/course/orbit.ts";
import { choices } from "../src/experiments/math-layout/course/prediction.ts";
import { differentRelease,predict } from "../src/experiments/math-layout/course/spring-questions.ts";
import { number } from "../src/experiments/math-layout/night/dom.ts";

test("each background and reachable topic has one unambiguous answer on new and limiting releases",()=>{
  for(const key of Object.keys(levels)){
    const level=levelFrom(key);
    for(const goal of [...available(levels[level].knows).steps,...studies]){
      const plan=suggested(goal,level);
      for(const start of [standard,{...standard,massKg:.5,rateNPerM:16,startM:0,speedMPerS:-.05},
        {...standard,massKg:3,rateNPerM:2,startM:-.5,speedMPerS:.8}]){
        let release=start;
        for(let i=0;i<4;i++){
          const challenge=predict({...plan,release}),q=choices(challenge,i);
          assert.equal(q.labels.length,3);
          const graded=q.labels.map((_,i)=>q.grade(i));
          assert.equal(graded.filter(v=>v.right).length,1);
          assert.equal(graded.find(v=>v.right)?.answer,challenge.correct[0]);
          assert.ok(graded.every(v=>v.explanation.length>12));
          assert.ok(challenge.at>=0&&challenge.at<=1000);
          const next=differentRelease(release,i+1);
          assert.notDeepEqual(next,release);
          assert.notEqual(free(next).omega,free(release).omega);
          release=next;
        }
      }
    }
  }
});
test("keys and near misses follow physical signs and the first quarter, even with an initial push",()=>{
  const base=suggested("observe","observe"),release={...standard,startM:0,speedMPerS:-.6};
  assert.equal(predict({...base,release}).correct[0],"Neither");
  const solution=predict({...suggested(),release});
  assert.equal(solution.correct[0],"−0.3 m");
  assert.equal(predict({...suggested("energy","energy"),release}).correct[0],"0.6 m/s");
  const source=suggested("frequency","engineering");
  assert.equal(predict(source).correct[0],number(free(source.release).period,4)+" s");
  assert.throws(()=>choices(solution,1).grade(-1),/one of/);
  assert.throws(()=>choices({...solution,alternatives:[solution.correct]},0),/distinct/);
  assert.throws(()=>differentRelease(standard,0),/first/);
});
