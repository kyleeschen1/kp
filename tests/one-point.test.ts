import assert from "node:assert/strict";
import test from "node:test";
import { commonStart, comparison, crossing, duration, factor, GrowthGap, horizon, income, money, percent, starts } from "../src/tutorial/one-point/model.ts";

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
