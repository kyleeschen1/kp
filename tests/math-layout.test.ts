import assert from "node:assert/strict";
import test from "node:test";
import { cases, numerator, slotChecks, slotExpression, tex } from "../src/experiments/math-layout/cases.ts";
import { layout, LayoutGap } from "../src/experiments/math-layout/layout.ts";
import { slotPlan } from "../src/experiments/math-layout/ink.ts";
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
    const { tracks } = slotPlan(display);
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
    const lifted = tracks.filter(t => t.lifted);
    assert.equal(lifted.length, 6);
    assert.ok(lifted.every(t => t.dx === 0 && t.dy < 0 && t.dy === lifted[0]!.dy));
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
