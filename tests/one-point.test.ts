import assert from "node:assert/strict";
import test from "node:test";
import { commonStart, comparison, crossing, duration, factor, GrowthGap, horizon, income, money, percent, starts } from "../src/tutorial/one-point/model.ts";

import { initial, link, settingsFrom, story, timeline } from "../src/tutorial/one-point/score.ts";
import { frame, type Frame } from "../src/tutorial/one-point/frame.ts";
import { tex } from "../src/tutorial/one-point/formulas.ts";

function near(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) <= 1e-12 * Math.max(1, Math.abs(expected)), actual + " vs " + expected);
}

test("one-point annual observations agree with independent compounding at every possible cutoff", () => {
  for (const start of starts) {
    for (let stop = 0; stop <= 72; stop++) {
      let a: number = start, b: number = start;
      for (let year = 0; year <= 72; year++) {
        const at = income(start, year, stop);
        near(at.steady, a);
        near(at.early, b);
        near(at.gap, b - a);
        near(at.ratio, b / a);
        a *= 1.02;
        b *= year < stop ? 1.03 : 1.02;
      }
      const { then, last, doubles } = comparison(start, stop);
      assert.equal(then.ratio, last.ratio);
      assert.equal(doubles, stop === 72);
      if (stop > 0 && stop < horizon) assert.ok(last.gap > then.gap);
      else if (!stop) assert.equal(last.gap, 0);
    }
  }
});

test("one-point threshold belongs to the ratio, not either country's doubling time", () => {
  assert.equal(horizon, 72);
  assert.equal(crossing.toFixed(2), "71.05");
  near(factor ** crossing, 2);
  const before = income(10000, 71), after = income(10000, 72);
  assert.ok(before.ratio < 2 && after.ratio > 2);
  assert.equal(before.ratio.toFixed(4), "1.9991");
  assert.equal(after.ratio.toFixed(4), "2.0187");
  assert.ok(income(10000, 24).early > 20000 && income(10000, 24).ratio < 2);
  const { then, last } = comparison(10000, 10);
  assert.equal(percent(last.lead), "10.25%");
  assert.equal(money(then.gap), "$1,249");
  assert.equal(money(last.gap), "$4,264");
  near(comparison(20000, 10).last.gap, 2 * last.gap);
  assert.equal(comparison(20000, 10).last.ratio, last.ratio);
});

test("one-point invalid inputs fail explicitly while fractional interpolation stays continuous", () => {
  for (const n of [NaN, Infinity, -1, 73]) {
    assert.throws(() => income(10000, n), GrowthGap);
    assert.throws(() => income(10000, 5, n), GrowthGap);
    assert.throws(() => duration(n), GrowthGap);
  }
  for (const n of [0, 0.5, -1, 100, 10001, NaN]) assert.throws(() => commonStart(n), GrowthGap);
  assert.throws(() => comparison(10000, 9.5), GrowthGap);
  assert.equal(income(10000, 10.5, 10).ratio, income(10000, 10).ratio);
  near(income(10000, 10, 10.5).steady, 10000 * 1.02 ** 10);
});

test("one-point shared reading positions and settings round-trip without borrowing another route", () => {
  for (const route of ["full", "graphs"] as const) {
    const options = { years: 0, start: 5000, route, lens: "ratio" } as const;
    const query = new URLSearchParams(link(options, "try"));
    assert.deepEqual(settingsFrom(query), options);
    const beats = story(options.start, route);
    const { rows, length, sample, locate } = timeline(beats, 568);
    assert.equal(beats.length, route === "full" ? 14 : 8);
    assert.equal(new Set(beats.map(b => b.id)).size, beats.length);
    for (const row of rows) {
      assert.equal(tex(row.beat).length > 0, "math" in row.beat);
      for (const t of [row.top, row.start, (row.start + row.end) / 2, row.end, row.bottom - 1]) {
        const { place } = sample(t);
        assert.equal(place.cue, row.beat.id);
        near(locate(place.cue, place.p).position + place.offset, t);
      }
    }
    assert.equal(sample(length).place.cue, "try");
    if (route === "graphs") assert.throws(() => locate("log", 0), GrowthGap);
    for (const p of [-.1, 1.1, Infinity, NaN]) assert.throws(() => locate("try", p), GrowthGap);
  }
  for (const query of ["years=", "years=0&years=10", "start=12", "route=none", "lens=foo", "years=-2", "p=.5"])
    assert.throws(() => settingsFrom(new URLSearchParams(query)), GrowthGap);
});

test("one-point graph and readout meet at every handoff, including the shortened reading", () => {
  for (const route of ["full", "graphs"] as const) {
    const options = { ...initial, route, years: 20, lens: "ratio" } as const;
    let last: Frame | undefined;
    for (const beat of story(options.start, route)) {
      const first = frame({ cue: beat.id, p: 0 }, options);
      if (last) {
        const { math: previousStep, ...outgoing } = last;
        const { math: nextStep, ...incoming } = first;
        assert.deepEqual(incoming, outgoing, beat.id);
        if (first.mathOpacity) assert.ok(previousStep && nextStep);
      }
      for (let i = 0; i <= 100; i++) {
        const f = frame({ cue: beat.id, p: i / 100 }, options);
        assert.ok(f.year >= 10 && f.year <= horizon);
        assert.ok(f.cutoff >= 0 && f.cutoff <= horizon);
        assert.ok([f.advantage, f.cash, f.controls, f.mathOpacity, f.pair].filter(a => a > 0).length <= 1);
        if (route === "graphs") assert.equal(f.math, undefined);
        if (f.zoom > 0) assert.equal(f.relative, 1);
        if (f.controls === 1) assert.equal(f.cutoff, 20);
        last = f;
      }
    }
    assert.equal(last?.relative, 1);
    assert.equal(last?.cutoff, 20);
  }
});
