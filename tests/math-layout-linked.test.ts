import assert from "node:assert/strict";
import test from "node:test";
import { directEquation, initial, readings, sampleLinks } from "../src/experiments/math-layout/night/equation.ts";

test("equal shapes for every witness, a parameter change and the vanishing coefficient", () => {
  const both = directEquation();
  assert.deepEqual(both.intent.targetEntityIds, ["target.factor.a.0", "target.factor.a.1"]);
  for (const c of [3, 3.15, 4, 4.9, 5]) for (const a of [4, 0] as const) {
    const reading = readings({ ...initial, c, a });
    assert.equal(reading.kind, "line");
    assert.ok(Math.abs(reading.slope - a / 2) < 1e-10);
    for (const row of reading.rows) {
      assert.ok(Math.abs(row.y - row.expanded) < 1e-10);
      assert.equal(row.y, a * (row.b + c) / 2 - 2);
      assert.ok(Math.abs(row.change - a * (c - 3) / 2) < 1e-10);
    }
    assert.equal(readings({ ...initial, c, a, d: -1 }).kind, "undefined");
  }
  for (const c of [NaN, -1, 6]) assert.throws(() => readings({ ...initial, c }), /comparison/);
  const map = sampleLinks();
  assert.equal(map.identities.length, 3);
  assert.deepEqual(map.identities.map(i => i.memberIds),
    [["plot.-1", "row.-1"], ["plot.0", "row.0"], ["plot.2", "row.2"]]);
});
