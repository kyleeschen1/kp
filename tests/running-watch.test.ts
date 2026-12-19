import assert from "node:assert/strict";
import test from "node:test";
import {
  accumulationAt, compareWindows, leveledSpeed, readingAt, RunningWatchGap,
  runDistance, runSpeed, runStrip
} from "../src/tutorial/ftc-running-watch.ts";
import { ftcStripBounds } from "../src/tutorial/ftc-finite-strip.ts";

const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-10, `${a} does not agree with ${b}`);

// Independent polynomial primitive, anchored at the start of the run.
const distance = (t: number) => 11 * t / 4 + ((t - 45) ** 3 + 45 ** 3) / 2700;

test("the same run poses a genuine contradiction and turns when the edges agree", () => {
  const at = (t: number) => readingAt(t, 60);
  close(at(60).mean, 10 / 3);
  close(at(65).now, at(65).mean);
  assert.equal(at(65).trend, "falling");
  close(at(70).now, 31 / 9);
  close(at(70).earlier, 37 / 9);
  close(at(70).mean, 28 / 9);
  close(at(70).distanceRate, -2 / 3);
  close(at(70).meanRate, -1 / 90);
  assert.equal(at(70).mean, at(80).mean);
  close(at(75).mean, 37 / 12);
  assert.equal(at(75).trend, "level");
  for (const epsilon of [1, 0.000001, 1e-12]) {
    assert.equal(at(75 - epsilon).trend, "falling");
    assert.equal(at(75 + epsilon).trend, "rising");
  }
  const other = readingAt(70, 30);
  assert.equal(other.now, at(70).now);
  assert.equal(other.start, 40);
  close(other.earlier, 25 / 9);
  close(other.meanRate, 1 / 45);
  assert.equal(other.trend, "rising");
});

test("finite comparisons cancel only the shared distance, even across the minimum", () => {
  assert.equal(compareWindows(70, 60, 10).change, 0);
  close(compareWindows(70, 60, 5).quotient, -1 / 3);
  close(compareWindows(70, 60, 1).quotient, -3 / 5);
  for (const width of [30, 60] as const) {
    for (let t = width; t <= 80; t += 0.25) {
      for (const h of [10, 5, 1.25, 0.001, 1e-7]) {
        const { original, next, common, incoming, outgoing, quotient, change } = compareWindows(t, width, h);
        close(original.distance, distance(t) - distance(t - width));
        close(next.distance, common.area + incoming.area);
        close(original.distance, common.area + outgoing.area);
        close(change, incoming.area - outgoing.area);
        close(change, next.distance - original.distance);
        close(quotient, incoming.mean - outgoing.mean);
        close(original.distanceRate, original.now - original.earlier);
      }
    }
  }
});

test("leveling conserves area throughout and the rectangle is trapped by the true extrema", () => {
  close(runStrip(40, 12).lowerHeight, 2.75);
  for (const start of [0, 10, 42, 45, 70, 72]) {
    for (const h of [10, 5, 1, 0.125, 0.000001]) {
      const strip = runStrip(start, h);
      close(runDistance(start), distance(start));
      close(strip.area, distance(start + h) - distance(start));
      assert.ok(strip.mean >= strip.lowerHeight && strip.mean <= strip.upperHeight);
      // Simpson is exact for this quadratic, at every point in the leveling motion.
      for (const fraction of [0, 0.1, 0.5, 0.99, 1]) {
        const height = (x: number) => leveledSpeed(strip, x, fraction);
        close(h * (height(start) + 4 * height(start + h / 2) + height(strip.end)) / 6, strip.area);
      }
    }
  }
});

test("a derivative and a small but finite average are distinct states", () => {
  const limit = accumulationAt(70, 0);
  assert.equal(limit.kind, "limit");
  assert.equal("strip" in limit, false);
  assert.equal(limit.slope, runSpeed(70));
  for (const h of [10, 5, 1, 0.01, 1e-7]) {
    const finite = accumulationAt(70, h);
    assert.equal(finite.kind, "finite");
    assert.ok(finite.slope > limit.slope);
    close(finite.value + finite.strip.area, finite.nextValue);
  }
});

test("invalid time, width and sample requests cannot silently clamp or invert the watch", () => {
  const gap = (f: () => unknown) => assert.throws(f, RunningWatchGap);
  for (const t of [-1, Infinity, NaN, 90.001]) gap(() => runDistance(t));
  gap(() => readingAt(59, 60));
  for (const h of [0, -1, NaN, 1e-20, Infinity]) gap(() => runStrip(60, h));
  gap(() => compareWindows(60, 30, 30));
  gap(() => compareWindows(89, 60, 2));
  gap(() => leveledSpeed(runStrip(70, 1), 71.1, 0.5));
  gap(() => leveledSpeed(runStrip(70, 1), 71, NaN));
  assert.throws(() => ftcStripBounds(1, 6, 4));
});
