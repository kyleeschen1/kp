import assert from "node:assert/strict";
import test from "node:test";
import { documentPassageCadence } from "../src/reader/preparation/public-api.ts";
import { passageGeometry } from "../src/tutorial/running-watch/passage.ts";
import { allCues, cueById, passages, watchFrame, type Cue, type CueId } from "../src/tutorial/running-watch/score.ts";
import { attention, focusRefs, targetIds } from "../src/tutorial/running-watch/attention.ts";
import { oneEdge, precision } from "../src/tutorial/running-watch/one-edge.ts";
import { notationMoment } from "../src/tutorial/running-watch/notation.ts";
import { RunningWatchGap } from "../src/tutorial/ftc-running-watch.ts";
import { amount, pairDigits, seconds } from "../src/tutorial/running-watch/plot.ts";
import { watchScales } from "../src/tutorial/running-watch/minute-graph.ts";
import { compareStrips } from "../src/tutorial/running-watch/cinema-pair.ts";
import { rectangles } from "../src/tutorial/running-watch/essay-strips.ts";
import { areaClock, distanceBounds } from "../src/tutorial/running-watch/closer-score.ts";
import { cancellationGuide, returnThought } from "../src/tutorial/running-watch/guidance.ts";
import { watchLights } from "../src/tutorial/running-watch/lighting.ts";

test("the rectangle withdraws during unit cancellation only after the factors arrive", () => {
  for (const viewport of [568, 844]) {
    const child = areaClock(viewport, "seconds");
    const parent = areaClock(viewport);
    for (const reduced of [false, true]) {
      let focused = false;
      for (let y = 0; y <= child.length; y++) {
        const { id, measure, cancel, lift } = child.sample(y, reduced);
        assert.equal(parent.sample(y, reduced).lift, 0);
        if (lift > 0) {
          assert.equal(id, "units");
          assert.equal(measure, 1);
        }
        if (id === "units" && cancel > 0 && cancel < 1) assert.equal(lift, 1);
        if (lift === 1) focused = true;
      }
      assert.ok(focused);
      assert.equal(child.sample(child.length, reduced).lift, 0);
    }
  }
});

test("a second explanation preserves the interrupted reading pause or action at either width", () => {
  const parent = areaClock(844), resized = areaClock(620), child = areaClock(620, "seconds");
  for (const row of parent.rows) {
    for (const y of [row.start, row.start + 24, row.start + 222, row.end - 1]) {
      const place = parent.productPlace(y);
      if (row.id !== "product" && row.id !== "units") assert.equal(place, undefined);
      else {
        assert.equal(resized.restoreProduct(place), y);
        assert.deepEqual(resized.sample(resized.restoreProduct(place), false), parent.sample(y, false));
      }
      assert.equal(child.productPlace(y), undefined);
    }
  }
  for (const offset of [-1, Infinity, NaN, parent.rows[0]!.end])
    assert.throws(() => parent.restoreProduct({ step: "units", offset }), RunningWatchGap);
  assert.throws(() => parent.restoreProduct({ step: "bounds", offset: 0 }), RunningWatchGap);
  assert.throws(() => child.restoreProduct({ step: "product", offset: 0 }), RunningWatchGap);
  for (const reduced of [true, false]) {
    assert.equal(child.sample(0, reduced).measure, 0);
    const last = child.sample(child.length, reduced);
    assert.equal(last.id, "distance");
    assert.equal(last.measure, 1);
    assert.equal(last.p, 1);
    assert.equal(last.frame.id, "rectangle");
  }
});

test("the area excursion is reversible and every displayed interval still contains the true distance", () => {
  const clock = areaClock(620);
  const r = watchFrame("minute", 1).reading;
  const counts = new Set<number>();
  for (let y = 0; y <= clock.length; y += 10) {
    const sample = clock.sample(y, false);
    const reduced = clock.sample(y, true);
    assert.ok(reduced.measure === undefined || reduced.measure === 0 || reduced.measure === 1);
    assert.equal(reduced.id, sample.id);
    if (sample.partition) {
      const { cells } = sample.partition;
      counts.add(cells.length);
      const display = distanceBounds(sample.partition).split(" < distance < ").map(Number.parseFloat);
      assert.ok(display[0]! <= r.distance && r.distance <= display[1]!);
    }
    clock.sample(clock.length, false);
    assert.deepEqual(clock.sample(y, false), sample);
  }
  assert.deepEqual([...counts], [4, 8, 16, 32, 64, 128]);
  assert.equal(clock.sample(clock.length, false).id, "finish");
  assert.throws(() => clock.sample(NaN, false), RunningWatchGap);
});

test("the speed rectangles cover the minute and bound its distance without replacing the watch reading", () => {
  const r = watchFrame("minute", 1).reading;
  let gap = Infinity;
  for (const count of [1, 2, 4, 8, 16, 32, 64, 128, 256]) {
    const { cells, low, high } = rectangles(r, count);
    assert.equal(cells[0]!.start, r.start);
    assert.equal(cells.at(-1)!.end, r.end);
    assert.ok(low < r.distance && r.distance < high);
    assert.ok(high - low < gap);
    gap = high - low;
    for (const [i, cell] of cells.entries()) {
      if (i) assert.equal(cells[i - 1]!.end, cell.start);
      assert.ok(cell.lowerHeight <= cell.sample && cell.sample <= cell.upperHeight);
    }
  }
  for (const bad of [0, 2.1, NaN, Infinity, 257]) assert.throws(() => rectangles(r, bad), RunningWatchGap);
});

test("the essay explains the fixed minute and recovers the original readings without advancing the watch", () => {
  const passage = passages[0];
  const clock = passageGeometry(passage, passage.cues.map(() => 135), 720, "essay");
  for (const [id, pause] of [["puzzle", "definition"], ["cancel", "recall"]] as const) {
    const row = clock.rows.find(item => item.id === id)!;
    const sample = clock.sample(row.settled + 30);
    assert.equal(sample.pause, pause);
    assert.deepEqual([sample.id, sample.p], [id, 1]);
    assert.equal(clock.sample(row.settled - 1).pause, undefined);
    assert.equal(clock.sample(row.settled + 30, true).pause, pause);
    assert.equal(clock.sample(row.bottom).pause, undefined);
    const seek = clock.seek(id, 1);
    assert.equal(clock.sample(seek).pause, undefined);
    assert.deepEqual(clock.sample(seek + (row.settled + 30 - seek)), sample);
  }
});

test("the two curved seconds share one scale and return to their own time bounds", () => {
  const frame = watchFrame("shared", 1);
  const c = frame.comparison;
  for (const width of [260, 360, 560]) {
    const scales = watchScales(width, 234);
    const g = scales.curve;
    const at = (p: number, reduced = false) => compareStrips(scales, c, p, reduced);
    const home = at(0);
    assert.equal(home.base, g.y(0));
    for (const [mark, strip] of [[home.leaving, c.outgoing], [home.entering, c.incoming]] as const) {
      assert.ok(Math.abs(mark.left - g.x(strip.start)) < 1e-9);
      assert.ok(Math.abs(mark.right - g.x(strip.end)) < 1e-9);
    }
    for (let i = 0; i <= 100; i++) {
      const { leaving, entering, base } = at(i / 100);
      assert.equal(base, home.base);
      assert.ok(leaving.left > 0 && leaving.right < entering.left && entering.right < width);
      assert.ok(Math.abs(leaving.size - entering.size) < 1e-9);
      assert.ok([0, 1].includes(at(i / 100, true).travel));
    }
    assert.deepEqual(at(1).leaving, home.leaving);
    assert.deepEqual(at(1).entering, home.entering);
    assert.equal(at(.4).travel, 1);
    assert.equal(at(.4).step, "compare");
    assert.deepEqual(at(.6), at(.6, true));
    assert.ok(g.y(c.outgoing.mean) < g.y(c.incoming.mean));
    assert.equal(c.change.toFixed(2), "-0.60");
  }
});

test("the comparison uses ordinary scroll distance at a single stable evidence moment", () => {
  const first = passages[0];
  const heights = first.cues.map(() => 70);
  for (const height of [580, 900]) {
    const old = passageGeometry(first, heights, height);
    const current = passageGeometry(first, heights, height, true);
    const middle = current.seek("shared", 1);
    const cadence = documentPassageCadence(height);
    const traceEnd = current.seek("puzzle", 1);
    assert.equal(current.sample(traceEnd - cadence.act / 2).average, .5);
    assert.equal(current.sample(traceEnd - cadence.act / 2).p, 1);
    assert.equal(current.sample(traceEnd).average, 1);
    assert.equal(current.seek("out", 1), old.seek("out", 1) + cadence.hold);
    const duration = current.length - old.length - cadence.hold;
    assert.ok(duration > 0);
    for (const fraction of [0, .5, .75, 1, .5, 0]) {
      const { id, pairing, p } = current.sample(middle + duration * (fraction - .5));
      assert.deepEqual([id, pairing, p], ["shared", fraction, 1]);
    }
    assert.equal(current.seek("collect", 0) - old.seek("collect", 0), duration + cadence.hold);
  }
});

test("the bracket darkens once while the light follows the reader's attention", () => {
  const at = (id: CueId, p: number, read = 1, release = 0) => {
    const frame = watchFrame(id, p);
    return watchLights(frame, returnThought(frame, read), release);
  };
  assert.equal(at("out", 1), undefined);
  assert.equal(at("out", 1, 1, .5)?.house, .5);
  for (const id of ["shared", "collect", "subtract", "cancel"] as const) {
    const entrance = at(id, 0, .28)!;
    assert.equal(entrance.heading, 1);
    assert.equal(entrance.area + entrance.group + entrance.pair, 0);
    for (let i = 0; i <= 100; i++) {
      const light = at(id, i / 100)!;
      assert.equal(light.house, 1);
      assert.ok(Object.values(light).every(value => value >= 0 && value <= 1));
    }
  }
  assert.equal(at("shared", 1)?.area, 1);
  assert.equal(at("collect", .5)?.pair, 1);
  assert.equal(at("subtract", .4)?.group, 1);
  const returning = at("cancel", .35)!;
  assert.equal(returning.pair, 1);
  assert.equal(at("cancel", .65)?.area, 1);
  assert.equal(at("cancel", 1)?.edges, 1);
  assert.equal(at("cancel", 1, 1, 1)?.house, 0);
  assert.equal(at("ten", 0), undefined);
  assert.deepEqual(at("cancel", .35), returning);
});

test("a sentence leads the movement and retains the previous thought on a cold seek", () => {
  const passage = passages[0];
  const clock = passageGeometry(passage, passage.cues.map(() => 98), 844);
  let previous: string = cueById("out").question;
  for (const { id, top, start, bottom } of clock.rows) {
    const thought = returnThought(watchFrame(id, 0), 1);
    assert.equal(!!thought, ["shared", "collect", "subtract", "cancel"].includes(id));
    if (!thought) continue;
    assert.equal(thought.previous, previous);
    previous = thought.before + thought.phrase + thought.after;
    const readEnd = start === top ? bottom : start;
    const sample = (t: number) => clock.sample(top + t * (readEnd - top));
    assert.equal(sample(0).reading, 0);
    assert.equal(clock.sample(top, true).reading, 1);
    assert.equal(sample(.98).p, sample(0).p);
    assert.equal(returnThought(watchFrame(id, 0), sample(.98).reading)?.pointing, 1);
    assert.equal(returnThought(watchFrame(id, 0), sample(.3).reading)?.pointing, 0);
  }
  const at = (p: number) => returnThought(watchFrame("cancel", p), 1)!;
  const middle = at(.64);
  assert.equal(middle.area, 1);
  assert.equal(middle.edges, 0);
  assert.equal(at(1).edges, 1);
  assert.equal(at(1).previous, previous);
  assert.equal(at(1).phrase, "the edges");
  assert.equal(returnThought(watchFrame("subtract", .1), 1)?.group, 1);
  assert.equal(returnThought(watchFrame("subtract", .4), 1)?.group, 0);
  assert.deepEqual(at(.64), middle);
});

test("watch guidance is local and reversible, with conclusions only at native endpoints", () => {
  const stages = ["shared", "collect", "subtract", "cancel"];
  for (const { id } of allCues) {
    const at = (p: number) => cancellationGuide(watchFrame(id, p));
    const mid = at(.5);
    assert.equal(!!mid, stages.includes(id));
    if (!mid) continue;
    assert.equal(mid.result, "");
    assert.equal(mid.strips, 0);
    assert.equal(at(1)?.result !== "", id !== "shared");
    assert.equal(at(.99)?.result, "");
    assert.deepEqual(at(.5), mid);
  }
  const atCancel = (p: number) => cancellationGuide(watchFrame("cancel", p))!;
  assert.equal(atCancel(0).overlap, 0);
  assert.equal(atCancel(.5).overlap > 0, true);
  assert.equal(atCancel(1).strips, 1);
});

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

test("the displayed comparison cannot invent a tie before either crossing", () => {
  for (let i = 0; i <= 280; i++) {
    const { now, mean } = watchFrame("opening", i / 280).reading;
    const digits = pairDigits(now, mean);
    assert.equal(now.toFixed(digits) === mean.toFixed(digits), i === 140);
    for (const cue of ["turn", "rise"] as const) {
      const r = watchFrame(cue, i / 280).reading;
      const precision = pairDigits(r.now, r.earlier);
      const equal = r.end === 75;
      assert.equal(seconds(r.end) === "75", equal);
      assert.equal(r.now.toFixed(precision) === r.earlier.toFixed(precision), equal);
      assert.equal(Number(amount(r.distanceRate).replace("−", "-")) === 0, equal);
    }
    for (const cue of ["ten", "five"] as const) {
      const c = watchFrame(cue, i / 280).comparison;
      const a = c.original.mean, b = c.next.mean;
      const d = pairDigits(a, b);
      assert.equal(a.toFixed(d) === b.toFixed(d), c.change === 0);
    }
  }
});

test("the right height is revealed with its derivative before the left", () => {
  const stop = (p: number) => watchFrame("minus", p);
  assert.deepEqual(notationMoment(stop(.42)), ["rates", 0]);
  assert.deepEqual(stop(.66).focus, ["upper"]);
  assert.deepEqual(stop(.8).focus, ["remove"]);
  const geometry = passageGeometry(passages[2], passages[2].cues.map(() => 84), 790);
  const reduced = geometry.sample(geometry.seek("minus", .5), true);
  assert.deepEqual(notationMoment(stop(reduced.p)), ["rates", 0]);
});
