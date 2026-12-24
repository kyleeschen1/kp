import assert from "node:assert/strict";
import test from "node:test";
import { wholeBindings, wholeAfter, wholeBefore } from "../src/experiments/math-layout/night/whole-step.ts";
import { wholePlan, wholeFrame } from "../src/experiments/math-layout/night/whole-motion.ts";
import { createKpOpaqueFractionFanOutFixture } from "../src/semantic/fraction-fan-out-fixture.ts";
import { layout } from "../src/experiments/math-layout/layout.ts";

test("one rigid translation per quotient with exact native endpoints and no extra bar at reunion", () => {
  const plan = wholePlan();
  assert.equal(plan.verified.condition.denominator.name,"q");
  const branches = plan.tracks.map(t => t.bundle);
  for (const p of [0,.34,.5,.58,.64,.8,1,.71,0]) {
    const frame = wholeFrame(plan,p);
    for (const side of ["first","second"]) {
      const poses = frame.filter((_,i) => branches[i] === side);
      assert.equal(poses.length,3);
      for (const pose of poses) assert.deepEqual(pose, poses[0]);
    }
    if (p !== 0 && p !== 1) continue;
    const box = layout(p === 0 ? wholeBefore : wholeAfter);
    const ink = plan.tracks.flatMap(({ mark },i) => {
      const pose = frame[i]!;
      return pose.opacity ? [{ x: mark.x + pose.x, y: mark.y + pose.y, char: mark.kind === "glyph" ? mark.char : "bar" }] : [];
    });
    assert.equal(ink.length,box.marks.length);
    for (const m of box.marks) {
      const x = m.x + (plan.box.width - box.width)/2;
      assert.equal(ink.filter(t => Math.abs(t.x - x) < 1e-8 && Math.abs(t.y - m.y) < 1e-8 &&
        t.char === (m.kind === "rule" ? "bar" : m.char)).length,1);
    }
  }
});

test("identically printed x cannot borrow a sibling role or a repeated binding", () => {
  const swapped = wholeBindings.map(edge => ({ ...edge }));
  const top = swapped.find(t => t.member === "numerator")!;
  const addend = swapped.find(t => t.member === "addend")!;
  [top.to,addend.to] = [addend.to,top.to];
  assert.throws(() => wholePlan(swapped), /Mismatched/);
  assert.throws(() => wholePlan([...wholeBindings,wholeBindings[1]!]), /duplicate/);
  assert.throws(() => wholePlan(wholeBindings.slice(1)), /Unclaimed/);
  const control = createKpOpaqueFractionFanOutFixture();
  assert.equal(control.verification.denominatorValue,3);
  assert.throws(() => createKpOpaqueFractionFanOutFixture({ secondCopyDenominator: 4 }));
});
