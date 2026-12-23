import assert from "node:assert/strict";
import test from "node:test";
import { entrance, lessonClock } from "../src/tutorial/isolate-x/clock.ts";
import { logReading, logScopes } from "../src/tutorial/isolate-x/pointing.ts";
import { lessonReference } from "../src/tutorial/isolate-x/reference.ts";
import { AlgebraGap, balance, latex, lesson, partsOf, productLine } from "../src/tutorial/isolate-x/score.ts";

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
      const symbols = partsOf(cue.line).flatMap(p => typeof p === "string" ? [] : [p[0]]);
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
      const reading = row.start;
      assert.equal(clock.sample(reading).prose, undefined);
      if (!row.index) continue;
      if (row.cue.section) {
        assert.equal(clock.sample(row.top).prose, undefined);
        assert.ok(row.start - row.top >= row.bottom - row.end);
        continue;
      }
      const previous = clock.rows[row.index - 1]!;
      assert.equal(clock.sample(row.top).prose?.next, row.index);
      let lastSlide = 0, lastMix = 0;
      for (let y = previous.end; y <= reading; y++) {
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

test("a factor owns all its marks, including its leading multiplication sign", () => {
  const { factors } = productLine([["lhs", "90"]], [
    [["a", "10"]], [["b", "3"], "^{", ["square", "2"], "}"]
  ]);
  assert.deepEqual([...factors.order], [["a", 0], ["times-b", 1], ["b", 1], ["square", 1]]);
  assert.throws(() => productLine([], [[["a", "2"]], [["a", "2"]]]), AlgebraGap);
  assert.throws(() => productLine([], [[["a", "2"]], []]), AlgebraGap);
});

test("products build and fold by occurrence, with the relation withheld through partial arithmetic", () => {
  const { rows } = lessonClock(lesson, 568);
  const build = rows.find(row => row.cue.id === "count")!.timing;
  const fold = rows.find(row => row.cue.id === "match")!.timing;
  for (const [timing, ids] of [[build, ["first", "second", "third", "fourth"]],
    [fold, ["fourth", "third", "second"]]] as const) {
    const leaving = timing === fold;
    const starts = ids.map(id => {
      const change = timing.presence(leaving, id);
      const dot = id === "first" ? undefined : timing.presence(leaving, "times-" + id);
      let first = -1, steps = 0;
      for (let y = 0; y <= timing.duration; y++) {
        const p = y / timing.duration;
        const amount = change(p);
        if (dot) assert.equal(dot(p), amount);
        if (amount > 0 && amount < 1) {
          assert.equal(timing.relation!(p), 0);
          if (first < 0) first = y;
          steps++;
        }
      }
      assert.ok(steps >= entrance - 1);
      return first;
    });
    assert.ok(starts.every((y, i) => !i || y > starts[i - 1]!));
    assert.throws(() => timing.presence(leaving, "unbound"), AlgebraGap);
  }
  for (const { timing } of rows) {
    if (!timing.relation) continue;
    assert.equal(timing.relation(0), 1);
    assert.equal(timing.relation(1), 1);
    for (let y = 1; y <= timing.duration; y++) {
      const delta: number = timing.relation(y / timing.duration) - timing.relation((y - 1) / timing.duration);
      assert.ok(Math.abs(delta) <= 1.5 / entrance);
    }
  }
});

test("algebra navigation preserves every occurrence, section and disclosure boundary", () => {
  const clock = lessonClock(lesson, 800);
  for (const [i, cue] of lesson.entries()) {
    for (const p of cue.action ? [0, .437, 1] : [0]) {
      const place = { cue: cue.id, p, offset: clock.readingOffset(cue) };
      const ref = lessonReference(lesson, place);
      const all = ref.groups.flatMap(group => group.steps);
      assert.deepEqual(all, lesson);
      assert.equal(ref.step, cue);
      assert.equal(ref.established, lesson[cue.action && p < 1 ? i - 1 : i]);
      assert.deepEqual(all.filter(ref.known), lesson.slice(0, lesson.indexOf(ref.established) + 1));
      assert.equal(clock.sample(clock.seek(place)).row.cue, cue);
    }
  }
  const origin = { cue: "log", p: .437, offset: 0 };
  const ref = lessonReference(lesson, origin);
  assert.deepEqual(ref.groups[2]!.steps.filter(cue => cue.line === "sixteen").map(cue => cue.id),
    ["sixteen", "restore", "name"]);
  assert.deepEqual(ref.pairs.map(row => row.cells.map(c => c.cue.id)), [
    ["factor", "power"], ["twice", "sixteen"], ["original", "power"], ["eight", "smaller"], ["divide", "log"]
  ]);
  for (const { cells } of ref.pairs) for (const cell of cells) {
    const place = { cue: cell.id, p: cell.result ? 1 : 0, offset: clock.readingOffset(cell.cue) };
    assert.equal(clock.sample(clock.seek(place)).row.cue, cell.cue);
  }
});

test("reference resolves by cue after reordering and rejects stale or ambiguous links", () => {
  const place = { cue: "name", p: 1, offset: 0 };
  const reordered = [...lesson];
  reordered.splice(3, 0, reordered.splice(4, 1)[0]!);
  const ref = lessonReference(reordered, place);
  assert.equal(ref.groups[0]!.steps[3]!.id, "eight");
  assert.equal(ref.pairs[3]!.cells[0]!.cue, reordered[3]);
  assert.throws(() => lessonReference(lesson.filter(c => c.id !== "divide"), place), { code: "missing-target" });
  assert.throws(() => lessonReference(lesson, { ...place, cue: "old" }), { code: "missing-target" });
  assert.throws(() => lessonReference([...lesson, lesson[0]!], place), { code: "invalid-score" });
  assert.throws(() => lessonReference(lesson.filter(c => c.id !== "raise"), place), { code: "invalid-score" });
});

test("a symbol belongs to this reading of the power, not every printed 2", () => {
  const log = logReading(lesson);
  for (const cue of lesson) {
    for (const p of [0, 0.437, 1]) {
      const expected = cue.id === "log" ? p : cue.id === "name" && p === 1 ? 0 :
        cue.id === "answer" && p === 0 ? 1 : undefined;
      assert.equal(log.position(cue, p), expected);
    }
  }
  assert.throws(() => logReading(lesson.filter(c => c.id !== "name")), AlgebraGap);
  assert.throws(() => logReading(lesson.map(c => c.id === "log" ? { ...c, action: "reset" } : c)), AlgebraGap);
});

test("logarithm scopes grow by containment and spell the existing right side", () => {
  assert.deepEqual(logScopes.map(({ id, tex, members }) => [id, tex, members]), [
    ["base", "2", ["base"]],
    ["operator", "\\log_{2}", ["log", "base"]],
    ["expression", "\\log_{2}16", ["log", "base", "remainder"]]
  ]);
  assert.equal("x=" + logScopes.at(-1)!.tex, latex("log"));
});
