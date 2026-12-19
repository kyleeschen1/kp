import assert from "node:assert/strict";
import test from "node:test";
import { RunningWatchGap } from "../src/tutorial/ftc-running-watch.ts";
import { allCues, watchFrame } from "../src/tutorial/running-watch/score.ts";
import {
  availableTargets, atCue, canCompare, evidenceQuery, readEvidence, witness, type Evidence
} from "../src/tutorial/running-watch/evidence.ts";
import { evidenceFrame, explanation } from "../src/tutorial/running-watch/explanation.ts";

const origin: Evidence = { origin: { cue: "turn", p: .4 }, target: "remove", visit: { kind: "mark" } };

test("when and where survive a fresh URL independently of the comparison being viewed", () => {
  for (const cue of allCues) for (const p of [0, .4, 1]) {
    const moment = atCue(cue.id, p);
    const frame = watchFrame(moment.cue, moment.p);
    for (const target of availableTargets(frame)) {
      const e: Evidence = { origin: moment, target, visit: { kind: "mark" } };
      assert.deepEqual(readEvidence(evidenceQuery(e)), e);
      assert.ok(explanation(e, witness(e)).body.length);
      assert.deepEqual(evidenceFrame(witness(e)), frame);
      if (!canCompare(target)) continue;
      for (const example of ["then", "here"] as const) for (const hundredths of [100, 1, 0]) {
        const detour: Evidence = { ...e, visit: { kind: "comparison", example, hundredths } };
        const restored = readEvidence(evidenceQuery(detour))!;
        assert.deepEqual(restored, detour);
        const result = witness(restored);
        assert.equal(result.kind, hundredths ? "finite" : "rate");
        assert.deepEqual(result.source, frame);
        const observed = evidenceFrame(result);
        assert.equal(observed.reading.end, example === "then" ? 70 : frame.reading.end);
        assert.equal(observed.reading.width, example === "then" ? 60 : frame.reading.width);
      }
    }
  }
});

test("the outer sign explains a loss, the inner sign locates the start", () => {
  assert.match(explanation(origin, witness(origin)).body, /3.56.*3.96/);
  const earlier: Evidence = { ...origin, target: "earlier" };
  assert.match(explanation(earlier, witness(earlier)).body, /60.*72.*12/);
  const a = witness({ ...origin, visit: { kind: "comparison", example: "then", hundredths: 100 } });
  const b = witness({ ...origin, visit: { kind: "comparison", example: "here", hundredths: 100 } });
  assert.ok(a.kind === "finite" && b.kind === "finite");
  assert.equal(a.comparison.change, -.6);
  assert.equal(b.comparison.change, -1 / 3);
  assert.deepEqual(a.source, b.source);
});

test("the score must recognize every part of the reference, including its endpoints", () => {
  const rejected = (value: URLSearchParams) => assert.throws(() => readEvidence(value), (err: unknown) =>
    err instanceof RunningWatchGap && err.code === "stale-reference");
  for (const [k, v] of Object.entries({
    rev: "0", run: "other", part: "one", from: "total", to: "narrow", p: "NaN",
    cue: "rise", point: "strip", private: "anything", example: "there", span: "45", note: "personal"
  })) {
    const q = evidenceQuery(origin);
    q.set(k, v);
    rejected(q);
  }
  const doubles = evidenceQuery(origin);
  doubles.append("p", "0.4");
  rejected(doubles);
  for (const key of evidenceQuery(origin).keys()) {
    const q = evidenceQuery(origin);
    q.delete(key);
    rejected(q);
  }
  for (const span of [-1, 101, Infinity, NaN, .3]) {
    assert.throws(() => evidenceQuery({ ...origin, visit: { kind: "comparison", example: "here", hundredths: span } }));
  }
  assert.equal(readEvidence(new URLSearchParams("cue=teacher")), undefined);
});

test("the question and switch withhold the trend until a fixed second setting is reached", () => {
  for (const p of [0, .3, .75, .999]) {
    const frame = watchFrame("setting", p);
    assert.deepEqual(availableTargets(frame), []);
    assert.equal(frame.illustration?.start, 10 + 30 * p);
    assert.equal(frame.illustration?.end, 70);
  }
  const fixed = watchFrame("setting", 1);
  assert.equal(fixed.illustration, undefined);
  assert.equal(fixed.reading.trend, "rising");
  assert.equal(fixed.reading.start, 40);
});
