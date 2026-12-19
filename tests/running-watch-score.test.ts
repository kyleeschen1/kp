import assert from "node:assert/strict";
import test from "node:test";
import { documentPassageCadence } from "../src/reader/preparation/public-api.ts";
import { passageGeometry } from "../src/tutorial/running-watch/passage.ts";
import { allCues, cueById, passages, watchFrame, type Cue } from "../src/tutorial/running-watch/score.ts";
import { attention, focusRefs, targetIds } from "../src/tutorial/running-watch/attention.ts";
import { oneEdge, precision } from "../src/tutorial/running-watch/one-edge.ts";
import { notationMoment } from "../src/tutorial/running-watch/notation.ts";
import { RunningWatchGap } from "../src/tutorial/ftc-running-watch.ts";
import { watchScales } from "../src/tutorial/running-watch/minute-graph.ts";

test("cue and correspondence identities stay distinct through both subtractions", () => {
  assert.equal(new Set(allCues.map(c => c.id)).size, allCues.length);
  assert.equal(attention.transmissions.length, targetIds.length);
  assert.deepEqual(focusRefs("remove"), ["left-edge", "subtract"]);
  assert.deepEqual(focusRefs("earlier"), ["left-time", "offset"]);
  for (const cue of allCues) {
    const frame = watchFrame(cue.id, .5);
    assert.equal(frame.cue, cue);
    // The unassisted teacher question must withhold authored emphasis.
    if (frame.illustration) assert.deepEqual(frame.refs, []);
    else assert.ok(frame.refs.length > 0);
  }
  assert.throws(() => cueById("absent"), RunningWatchGap);
  assert.throws(() => watchFrame("opening", NaN), RunningWatchGap);
});

test("each real operation has native distance on both viewports and a reversible location", () => {
  for (const h of [620, 932]) for (const passage of passages) {
    const heights = passage.cues.map((_, i) => 72 + i);
    const geometry = passageGeometry(passage, heights, h);
    const { read, act } = documentPassageCadence(h);
    for (const [i, row] of geometry.rows.entries()) {
      const cue: Cue = cueById(row.id);
      assert.equal(row.bottom - row.end, heights[i]);
      if (!cue.action) {
        assert.equal(row.end, row.top);
        continue;
      }
      assert.equal(row.start - row.top, read);
      assert.equal(row.end - row.start, act);
      for (const value of [1, .43, .2, 0, .8, 1]) {
        const y = geometry.seek(row.id, value);
        const { id, p } = geometry.sample(y);
        assert.equal(id, row.id);
        assert.ok(Math.abs(value - p) < 1e-12);
        geometry.sample(geometry.length);
        assert.equal(geometry.sample(y).p, p);
      }
    }
    assert.throws(() => geometry.sample(Infinity), RunningWatchGap);
  }
  const geo = passageGeometry(passages[0], passages[0].cues.map(() => 84), 700);
  assert.equal(geo.sample(geo.seek("opening", .4), true).p, .5);
});

test("the signed distance, trace, and return keep the same time and fixed duration", () => {
  const opened = watchFrame("opening", 1);
  assert.deepEqual(opened.reading, watchFrame("return", 0).reading);
  assert.equal(watchFrame("turn", .4).reading.end, 72);
  assert.equal(watchFrame("turn", 1).reading.trend, "level");
  assert.equal(watchFrame("rise", 1).reading.mean, opened.reading.mean);
  for (const p of [0, .125, .375, 1]) {
    const cancel = watchFrame("cancel", p);
    assert.deepEqual(notationMoment(cancel), ["cancel", p]);
    assert.equal(cancel.comparison.change, -.6);
    for (const cue of ["ten", "five"] as const) assert.equal(watchFrame(cue, p).reading.end, 70);
  }
  assert.deepEqual(watchFrame("ten", 1).comparison, watchFrame("five", 0).comparison);
  const g = watchScales(330, 174).curve;
  assert.ok(g.x(71) - g.x(70) < 4);
  assert.ok(g.y(opened.reading.earlier) < g.y(opened.reading.now));
});

test("the reader sees a finite positive strip until the last limit pose", () => {
  const begin = oneEdge(watchFrame("increment", 0));
  assert.equal(begin.sample, undefined);
  const constant = oneEdge(watchFrame("level", 0)).sample;
  for (const p of [0, 0.1, 0.5, 1, .24]) {
    const edge = oneEdge(watchFrame("level", p));
    assert.deepEqual(edge.sample, constant);
    assert.equal(edge.leveling, p);
  }
  for (let i = 0; i < 280; i++) {
    const { sample } = oneEdge(watchFrame("limit", i / 280));
    assert.ok(sample?.kind === "finite");
    const { mean, lowerHeight, upperHeight } = sample.strip;
    const digits = precision(sample);
    assert.notEqual(mean.toFixed(digits), upperHeight.toFixed(digits));
    assert.notEqual(mean.toFixed(digits), lowerHeight.toFixed(digits));
    assert.ok(oneEdge(watchFrame("limit", (i + 1) / 280)).sample!.slope < sample.slope);
  }
  const end = oneEdge(watchFrame("limit", 1)).sample;
  assert.equal(end?.kind, "limit");
  assert.deepEqual(end, oneEdge(watchFrame("derivative", 0)).sample);
});
