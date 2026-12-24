import assert from "node:assert/strict";
import test from "node:test";
import { cases, numerator, slotChecks, slotExpression, tex } from "../src/experiments/math-layout/cases.ts";
import { layout, LayoutGap } from "../src/experiments/math-layout/layout.ts";
import { bindSlot, restored, sampleSlot, slotPlan } from "../src/experiments/math-layout/slot-motion.ts";
import { distributed, numeratorBindings, verifyNumerator } from "../src/experiments/math-layout/distribution.ts";
import { renderLatexToHtml } from "../src/rendering/katex-adapter.ts";

test("both styles have deterministic geometry or an explicit limit with a working reference", () => {
  assert.equal(new Set(cases.map(c => c.id)).size, cases.length);
  for (const style of ["display", "text"] as const) {
    for (const { id, notation } of [...cases, ...slotChecks]) {
      const html = renderLatexToHtml(tex(notation), { displayMode: style === "display" });
      assert.doesNotMatch(html, /katex-error/);
      if (id === "stretch") {
        assert.throws(() => layout(notation, style), (error: unknown) =>
          error instanceof LayoutGap && error.path === "root.left" && /assembled/.test(error.message));
        continue;
      }
      const box = layout(notation, style);
      assert.deepEqual(layout(notation, style), box);
      assert.ok(box.width > 0 && box.rise > 0 && box.depth >= 0);
      assert.equal(new Set(box.marks.map(m => m.id)).size, box.marks.length);
      for (const m of box.marks) {
        assert.ok(m.x >= 0 && m.x <= box.width && m.y >= -box.rise && m.y <= box.depth, id + " " + m.id);
        assert.ok(Number.isFinite(m.size) && m.size > 0);
        if (m.kind === "rule") assert.ok(m.width > 0 && m.x + m.size * m.width <= box.width + 1e-6);
      }
    }
  }
});

test("binary and unary minus have distinct gaps in the same expression", () => {
  const marks = layout("-x-x+(-x)").marks;
  const after = (i: number) => marks[i + 1]!.x - marks[i]!.x;
  assert.ok(after(2) > after(0));
  assert.ok(Math.abs(after(6) - after(0)) < 1e-9);
});

test("releasing the slot reaches the recomputed geometry using only retained marks", () => {
  for (const display of [true, false]) {
    const style = display ? "display" : "text";
    const full = layout(slotExpression(numerator), style);
    const held = layout(slotExpression({ phantom: numerator }), style);
    assert.deepEqual(held, { ...full, marks: full.marks.filter(m => !m.id.includes(".top.")) });
    const plan = slotPlan(display), { tracks } = plan;
    const released = layout(slotExpression(""), display ? "display" : "text");
    const survivors = tracks.filter(t => !t.lifted);
    assert.deepEqual(survivors.map(t => t.m.id), released.marks.map(m => m.id));
    for (const [i, { m, dx, dy, scale }] of survivors.entries()) {
      const end = released.marks[i]!;
      assert.ok(Math.abs(m.x + dx - end.x) < 1e-9);
      assert.ok(Math.abs(m.y + dy - end.y) < 1e-9);
      if (m.kind === "rule" && end.kind === "rule") {
        assert.ok(scale < 1 && Math.abs(m.width * scale - end.width) < 1e-9);
      } else assert.equal(scale, 1);
    }
    const lifted = tracks.filter(t => t.lifted && t.role !== "copy");
    assert.equal(lifted.length, 6);
    const heldFrame = sampleSlot(plan, .25);
    assert.equal(heldFrame.filter(p => p.opacity === 1).length, full.marks.length);
    assert.ok(lifted.every(t => t.dx === 0 && t.dy < 0 && t.dy === lifted[0]!.dy));
  }
});

test("the same factor reaches both products through distinct verified occurrences", () => {
  assert.equal(tex(slotExpression(numerator)), "y=\\frac{a(b+c)}{d+1}+z");
  assert.equal(tex(slotExpression(distributed)), "y=\\frac{ab+ac}{d+1}+z");
  const { intent, targets } = verifyNumerator();
  assert.deepEqual(intent.sourceEntityIds, ["source.factor.a"]);
  assert.deepEqual(intent.targetEntityIds, ["target.factor.a.0", "target.factor.a.1"]);
  for (const id of intent.targetEntityIds) {
    const from = [...targets].filter(([, ids]) => ids.includes(id)).map(([source]) => source);
    assert.deepEqual(from, intent.sourceEntityIds);
  }
  assert.deepEqual(targets.get("source.addend.b"), ["target.addend.0"]);
  assert.deepEqual(targets.get("source.addend.c"), ["target.addend.1"]);
  assert.deepEqual(targets.get("source.group.plus"), ["target.root.plus"]);
  assert.deepEqual(targets.get("source.group.open"), []);
  assert.deepEqual(targets.get("source.group.close"), []);
});

test("missing, swapped or duplicated bindings produce a located gap even for identical glyphs", () => {
  const gap = (err: unknown) => err instanceof LayoutGap && err.path.length > 0;
  for (const ids of [[], ["target.factor.a.0"], ["target.factor.a.0", "target.factor.a.0"],
    ["target.factor.a.1", "target.factor.a.0"], ["target.addend.0", "target.factor.a.1"]]) {
    assert.throws(() => verifyNumerator({ ...numeratorBindings, "factor-copies": ids }), gap);
  }
  const first = layout(slotExpression(numerator)), empty = layout(slotExpression(""));
  const last = layout(slotExpression(distributed));
  const swapped = last.marks.map(m => m.occurrence === "target.factor.a.1" ? { ...m, occurrence: "target.factor.a.0" } :
    m.occurrence === "target.factor.a.0" ? { ...m, occurrence: "target.factor.a.1" } : m);
  assert.throws(() => bindSlot(first, empty, { ...last, marks: swapped }), gap);
  assert.throws(() => bindSlot(first, empty, layout({ row: ["y=", { numerator: distributed,
    denominator: "d-1" }, "+z"] })), gap);
  assert.throws(() => bindSlot(first, empty, { ...last, marks: last.marks.slice(1) }), gap);
  assert.throws(() => bindSlot(first, empty, { ...last, marks: [...last.marks, last.marks[0]!] }), gap);
});

test("restoration retraces the vacancy and distribution settles to exactly the new layout", () => {
  for (const display of [true, false]) {
    const plan = slotPlan(display);
    const target = layout(slotExpression(distributed), display ? "display" : "text");
    assert.deepEqual(sampleSlot(plan, restored), sampleSlot(plan, 0));
    assert.deepEqual(sampleSlot(plan, .625), sampleSlot(plan, .25));
    assert.deepEqual(sampleSlot(plan, .5625), sampleSlot(plan, .375));
    const settled = sampleSlot(plan, 1);
    const remaining = new Set(target.marks.map(m => m.id));
    for (const [i, track] of plan.tracks.entries()) {
      const pose = settled[i]!;
      if (track.role === "grouping") {
        assert.equal(pose.opacity, 0);
        continue;
      }
      const m = target.marks.find(m => m.id === track.end.id)!;
      assert.ok(remaining.delete(m.id));
      assert.equal(pose.opacity, 1);
      assert.equal(pose.x, m.x);
      assert.equal(pose.y, m.y);
      if (track.m.kind === "rule" && m.kind === "rule")
        assert.ok(Math.abs(track.m.width * pose.stretch - m.width) < 1e-9);
      else assert.equal(pose.stretch, 1);
    }
    assert.equal(remaining.size, 0);
    const factor = plan.tracks.findIndex(t => t.role === "factor");
    const copy = plan.tracks.findIndex(t => t.role === "copy");
    const halfway = sampleSlot(plan, .91);
    assert.ok(halfway[copy]!.y < halfway[factor]!.y);
    assert.equal(halfway[copy]!.opacity, 1);
    for (const p of [0, .25, .5, restored, .865, .88, .885, .91, .94, .975, 1, .91, restored]) {
      const frame = sampleSlot(plan, p);
      const a = frame[factor]!, b = frame[copy]!;
      assert.equal(a.opacity, 1);
      if (p <= restored || (a.x === b.x && a.y === b.y)) assert.equal(b.opacity, 0);
      // Neither direction should read as ab+c while the second a is absent.
      plan.tracks.forEach((track, i) => {
        if (track.role === "grouping") assert.ok(frame[i]!.opacity + b.opacity >= 1);
      });
      assert.ok(frame.every(pose => pose.y >= -plan.box.rise && pose.y <= plan.box.depth));
      if (p === .91) assert.deepEqual(frame, halfway);
    }
  }
});

test("matrix columns size together and invalid geometry gets a located gap", () => {
  const columns = (entry: string) => layout({ matrix: [[entry, "x"], ["a", "x"]] }).marks
    .filter(m => m.kind === "glyph" && m.char === "x").map(m => m.x);
  const narrow = columns("b");
  const wide = columns("100");
  assert.equal(wide[0], wide[1]);
  assert.ok(wide[0]! > narrow[0]!);
  assert.throws(() => layout({ matrix: [["1", "2"], ["3"]] }), LayoutGap);
  assert.throws(() => layout("🕒"), LayoutGap);
});
