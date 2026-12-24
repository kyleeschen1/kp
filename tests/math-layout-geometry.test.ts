import test from "node:test";
import assert from "node:assert/strict";
import { geometryFor, type Destination } from "../src/experiments/math-layout/night/live-geometry.ts";
import { sampleSlot, slotPlan } from "../src/experiments/math-layout/slot-motion.ts";

test("inspector reports the actual slot and separate origin, destination and live instance", () => {
  const plan = slotPlan(true);
  const sample = geometryFor(plan);
  const at = (p: number, choice: Destination = "source") => sample(choice, p, sampleSlot(plan, p));
  assert.equal(at(0).bar.width, at(.25).bar.width);
  assert.ok(at(.5).slot.width < at(.25).slot.width);
  assert.equal(at(.5).slot.width, at(.5).bar.width);
  assert.deepEqual(at(0), at(.75));
  assert.equal(at(.75, "second").visible, false);
  const dest = at(1, "second");
  assert.equal(dest.source, at(0).source);
  assert.notEqual(dest.occurrence, at(1, "first").occurrence);
  assert.notEqual(dest.instance, at(1, "first").instance);
  assert.equal(dest.target.x, at(.91, "second").target.x);
  assert.notEqual(at(.91, "second").live.x, dest.endpoint.x);
  assert.deepEqual(dest.live, dest.endpoint);
  assert.deepEqual(at(1,"first").live, at(1,"first").endpoint);
});
