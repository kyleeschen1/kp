import assert from "node:assert/strict";
import test from "node:test";
import { lessonClock } from "../src/tutorial/isolate-x/clock.ts";
import { AlgebraGap, balance, latex, lesson, lines } from "../src/tutorial/isolate-x/score.ts";

test("each authored operation, check and change of problem has a distinct readable endpoint", () => {
  assert.deepEqual(lesson.map(cue => latex(cue.line)), [
    "2x+3=19", "2x+3-3=19-3", "2x=16", "\\dfrac{2x}{2}=\\dfrac{16}{2}", "x=8",
    "2\\cdot8+3=19", "2x+3=19", "2^{x}+3=19", "2^{x}+3=19",
    "2^{x}+3-3=19-3", "2^{x}=16", "\\dfrac{2^{x}}{2}=\\dfrac{16}{2}", "2^{x-1}=8",
    "2^{x}=16", "2^{x}=2\\cdot2\\cdot2\\cdot2", "2^{x}=2^{4}", "2^{x}=16",
    "x=\\log_{2}16", "x=\\log_{2}16=4", "2^{4}+3=19", "3^{x}+5=32"
  ]);
  assert.deepEqual(balance.map(cue => latex(cue.line)),
    ["19=19", "19-3=19-3", "16=16", "16+3=16+3", "19=19"]);
  const factor = (19 - 3) / 2, exponent = Math.log2(19 - 3);
  assert.equal(2 * factor + 3, 19);
  assert.equal(2 ** exponent + 3, 19);
  assert.equal(2 ** (exponent - 1), (19 - 3) / 2);
  assert.notEqual(2 ** factor + 3, 19);
  assert.equal(3 ** 3 + 5, 32);
  for (const sequence of [lesson, balance]) {
    assert.equal(new Set(sequence.map(cue => cue.id)).size, sequence.length);
    for (const [i, cue] of sequence.entries()) {
      if (!cue.action) {
        assert.ok(sequence[i + 1]?.action);
        if (i > 0) assert.equal(cue.line, sequence[i - 1]!.line);
      }
      if (cue.claim) assert.equal(cue.copy, cue.claim.join("both sides"));
      const symbols = lines[cue.line].flatMap(p => typeof p === "string" ? [] : [p[0]]);
      assert.equal(new Set(symbols).size, symbols.length);
    }
  }
});

test("reading holds, exact visits and motion are reversible on the same clock at phone and desktop heights", () => {
  for (const cues of [lesson, balance]) {
    const phone = lessonClock(cues, 568);
    const desktop = lessonClock(cues, 900);
    for (let y = 0; y < phone.length; y++) {
      const { place } = phone.sample(y);
      assert.ok(Math.abs(desktop.seek(place) - y) < 1e-8);
    }
    for (const row of phone.rows) {
      if (!row.cue.action) continue;
      for (const p of [0, .001, .437, .5, .999, 1]) {
        const y = desktop.seek({ cue: row.cue.id, p, offset: 0 });
        assert.ok(Math.abs(phone.sample(y).place.p - p) < 1e-8);
      }
    }
    for (const p of [-.01, 1.01, NaN, Infinity]) {
      assert.throws(() => phone.seek({ cue: cues[0]!.id, p, offset: 0 }), AlgebraGap);
    }
    assert.throws(() => phone.seek({ cue: "absent", p: 0, offset: 0 }), AlgebraGap);
  }
});

test("the explanation changes only over the shared equation between operations", () => {
  for (const cues of [lesson, balance]) {
    const clock = lessonClock(cues, 568);
    for (const row of clock.rows) {
      const reading = row.cue.action ? row.start : row.top + clock.readingOffset;
      assert.equal(clock.sample(reading).prose, undefined);
      if (!row.index) continue;
      const previous = clock.rows[row.index - 1]!;
      assert.equal(clock.sample(row.top).prose?.next, row.index);
      let lastSlide = 0, lastMix = 0;
      for (let y = previous.bottom - clock.readingOffset; y <= reading; y++) {
        const { prose, place } = clock.sample(y);
        if (!prose) continue;
        assert.equal(prose.next, row.index);
        assert.equal(place.p, y < row.top && previous.cue.action ? 1 : 0);
        assert.deepEqual(clock.sample(clock.seek(place)).prose, prose);
        for (const [now, last] of [[prose.slide, lastSlide], [prose.mix, lastMix]] as const) {
          assert.ok(now >= last && now - last < .1);
        }
        lastSlide = prose.slide;
        lastMix = prose.mix;
      }
      assert.ok(lastMix > .9 && lastSlide > .9);
    }
  }
});
