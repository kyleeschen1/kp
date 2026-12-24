import assert from "node:assert/strict";
import test from "node:test";
import { question,solution } from "../src/experiments/math-layout/night/factor-card.ts";
import { fractionStep } from "../src/experiments/math-layout/distribution.ts";
import { LayoutGap } from "../src/experiments/math-layout/layout.ts";

test("the card asks for the second product without exporting its key or its links", () => {
  const prompt = question();
  assert.equal(prompt.text,"a(b+c) = ab + □");
  assert.deepEqual(Object.keys(prompt),["text","spoken","ref"]);
  assert.doesNotMatch(JSON.stringify(prompt),/\bac\b|times c|target\.factor|\?view=|answer/);
  const key = solution(prompt.ref);
  assert.equal(key.answer,"ac");
  assert.equal(key.rule,"a(b+c) = ab+ac");
  assert.equal(key.source.revision,prompt.ref.revision);
  assert.equal(key.source.occurrence,fractionStep.source.factors[0].id);
  assert.deepEqual(key.trace.map(edge=>edge.to),fractionStep.target.terms[1]!.factors.map(f=>f.id));
  assert.equal(key.trace[1]!.from,fractionStep.source.factors[1].terms[1].id);
  assert.throws(() => solution({...prompt.ref,revision:"old"}),LayoutGap);
  assert.throws(() => solution({...prompt.ref,part:fractionStep.target.terms[0]!.id}),LayoutGap);
});

test("the wrong answer has a genuine coincidence, a witness and a checkable error term", () => {
  const {coincidence,witness,compare} = solution(question().ref);
  assert.deepEqual(coincidence,{a:1,b:3,c:4,grouped:7,expanded:7,shortcut:7});
  assert.deepEqual(witness,{a:2,b:3,c:4,grouped:14,expanded:14,shortcut:10});
  for (const a of [-2,0,1,2,5]) for (const b of [-1,0,4]) for (const c of [-2,0,4]) {
    const {grouped,expanded,shortcut} = compare(a,b,c);
    assert.equal(grouped,expanded);
    assert.ok(grouped-shortcut === (a-1)*c);
    assert.equal(shortcut === grouped, a===1 || c===0);
  }
});
