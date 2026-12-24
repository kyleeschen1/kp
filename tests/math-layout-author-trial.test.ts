import { test } from "node:test";
import assert from "node:assert/strict";
import { tex } from "../src/experiments/math-layout/cases.ts";
import { names,match,variants,backward } from "../src/experiments/math-layout/course/chain-example.ts";
import { sequenceLink,compareCost,decodeSequence,prediction,background,parseSequence,trial } from "../src/experiments/math-layout/course/substitution-source.ts";
import { pieceTracks } from "../src/experiments/math-layout/course/piece-tracks.ts";
import { choices } from "../src/experiments/math-layout/course/prediction.ts";
import { LayoutGap } from "../src/experiments/math-layout/layout-values.ts";

test("prerequisites, the chosen rule match and a fresh reader survive a source round trip",()=>{
  for(let mask=0;mask<8;mask++){
    const knows=background.filter((_,i)=>mask&(1<<i));
    for(const letter of names)for(const [factor] of variants){
      const lesson=trial(knows,letter,factor);
      assert.equal(lesson.steps.length,6-knows.length);
      const link=new URL(sequenceLink(lesson,true),"https://example.invalid");
      const copy=decodeSequence(link.hash);
      assert.deepEqual(copy,lesson);
      const q=choices(prediction(copy),0);
      const answer=q.labels.find((_,i)=>q.grade(i).right)!;
      assert.ok(answer.includes("d"+letter));
      assert.equal(answer.includes("separate"),factor==="extra");
      assert.equal(answer.includes("half"),factor==="scaled");
    }
  }
  const cost=compareCost(trial());
  assert.equal(cost.current.fields,cost.spring.fields);
  assert.equal(cost.current.steps,6);
  assert.equal(cost.current.bytes,new TextEncoder().encode(JSON.stringify(trial())).length);
});
test("changing the dummy changes its ink and reading without changing identity, endpoints or timing",()=>{
  for(const [factor] of variants){
    const standard=backward(factor),baseline=pieceTracks(standard);
    for(const symbol of names){
      const proof=backward(factor,symbol),tracks=pieceTracks(proof);
      assert.deepEqual([...tracks.material.keys()],[...baseline.material.keys()]);
      assert.deepEqual(proof.moves,standard.moves);
      assert.deepEqual(proof.steps.at(-1),standard.steps.at(-1));
      const middle=proof.steps[2]!;
      assert.match(tex(middle.notation),new RegExp("d"+symbol));
      assert.match(middle.reading,new RegExp("Use "+symbol+" and d"+symbol));
      for(let n=0;n<=40;n++)assert.ok(tracks.sample(n/40).every(m=>Number.isFinite(m.x+m.y+m.sx+m.sy+m.opacity)));
    }
    const m=match(factor);
    for(let i=-40;i<=40;i++){
      const x=i/20;
      assert.ok(Math.abs(m.recovered(x)+m.remainder(x)-m.integrand(x))<1e-12);
    }
  }
});
test("a teacher can review a known rule, reorder independent steps and locate invalid edits",()=>{
  const initial=trial(),edit=(value:object)=>parseSequence(JSON.stringify({...initial,...value}));
  const steps=["sine","power","chain","predict","substitute","verify"];
  assert.deepEqual(edit({steps,knows:["power"]}).steps,steps);
  assert.throws(()=>edit({steps:steps.slice(1)}),/Add.*cosine/);
  assert.throws(()=>edit({steps:["substitute","predict","verify"],knows:background}),/Move/);
  assert.throws(()=>edit({symbol:"x"}),/original variable/);
  for(const patch of [{version:2},{at:.3},{factor:"a"},{script:"x"},{knows:["sine","sine"]},
    {knows:["substitute"]},{steps:[]},{steps:["power","power"]},{steps:["invent"]},{steps:1}])
    assert.throws(()=>edit(patch),LayoutGap);
  assert.throws(()=>decodeSequence("#%G"),/incomplete/);
  assert.throws(()=>parseSequence('{"at":1,'+JSON.stringify(initial).slice(1)),/only once/);
});
