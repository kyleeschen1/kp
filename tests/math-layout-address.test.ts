import assert from "node:assert/strict";
import test from "node:test";
import {slotPlan,sampleSlot} from "../src/experiments/math-layout/slot-motion.ts";
import {factorTopics} from "../src/experiments/math-layout/night/factor-address.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout.ts";

test("a return address needs one visible occurrence at the same revision and playhead", () => {
  const plan = slotPlan(true), topics = factorTopics(plan);
  for (let i=0;i<=1000;i+=5) {
    const p = i/1000, poses = sampleSlot(plan,p);
    for (const choice of topics.available(poses)) {
      if (!choice.visible) {
        assert.throws(() => topics.save(choice,p,22),LayoutGap);
        continue;
      }
      const where = topics.save(choice,p,22);
      assert.deepEqual(topics.locate(where),choice);
      assert.equal(where.offset,22);
    }
  }
  const choices = topics.available(sampleSlot(plan,.91));
  const ref = topics.save(choices[1]!,.91,12);
  for (const difference of [{revision:"different"},{view:"prose"},{step:"expand"},{progress:750},
    {offset:NaN},{instance:choices[0]!.instance},{occurrence:choices[0]!.occurrence}])
    assert.throws(() => topics.locate({...ref,...difference}),LayoutGap);
  assert.throws(() => factorTopics({...plan,tracks:[...plan.tracks,plan.copy]}),LayoutGap);
});
