import test from "node:test";
import assert from "node:assert/strict";
import { anchors,compositionPage } from "../src/experiments/math-layout/passage/page.ts";
import { orders } from "../src/experiments/math-layout/course/composition.ts";
import { mathML } from "../src/experiments/math-layout/face/reading.ts";

test("the permanent article follows the three checked states and both orders",()=>{
  const page=compositionPage();
  let prior=-1;
  for(const [i,step] of orders.fg.proof.steps.entries()){
    const start=page.indexOf(`id="${anchors[i]}"`),end=page.indexOf("</figure>",start);
    assert.ok(start>prior&&end>start);
    assert.ok(page.slice(start,end).includes(mathML(step.notation)));
    prior=end;
  }
  assert.equal(page.match(/<math /g)?.length,5);
  for(const c of Object.values(orders))assert.ok(page.includes("<strong>"+c.at(2).result+"</strong>"));
});
