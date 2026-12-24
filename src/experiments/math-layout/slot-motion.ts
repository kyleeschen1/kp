import { sampleKpLessonCanonicalDistributionMotion, type KpLessonCanonicalDistributionMotionFrame }
  from "../../animation/distribution-motion-profile.ts";
import { slotExpression } from "./cases.ts";
import { fractionStep, verifyNumerator } from "./distribution.ts";
import { glyphHeight, layout, LayoutGap, type Box, type Mark } from "./layout.ts";

export const stops = ["Original", "Hold", "Release", "Restore", "Distribute"] as const;
export const restored = stops.indexOf("Restore") / (stops.length - 1);

type Track = { m: Mark; dx: number; dy: number; scale: number; lifted: boolean } & (
  | { role: "grouping"; end: null }
  | { role: "context" | "retained" | "factor"; end: Mark }
  | { role: "copy"; end: Mark; leader: Mark; height: number; clearance: number }
);

function stretch(m: Mark, target: Mark) {
  return m.kind === "rule" && target.kind === "rule" ? target.width / m.width : 1;
}

// Consume each endpoint once. Text equality checks a declared pairing,
// it never chooses the destination of a plus sign or a repeated letter.
function remaining(box: Box) {
  const byId = new Map(box.marks.map(m => [m.occurrence ?? m.id, m]));
  if (byId.size !== box.marks.length) throw new LayoutGap("slot", "Duplicate endpoint occurrence.");
  return {
    take(source: Mark, id: string) {
      const m = byId.get(id);
      if (!m) throw new LayoutGap(id, "Missing or already claimed endpoint.");
      if (m.kind !== source.kind || m.size !== source.size ||
          (m.kind === "glyph" && source.kind === "glyph" && (m.char !== source.char || m.face !== source.face)))
        throw new LayoutGap(id, "Incompatible ink for retained occurrence.");
      byId.delete(id);
      return m;
    },
    check() {
      for (const id of byId.keys()) throw new LayoutGap(id, "Unclaimed endpoint.");
    }
  };
}

export function slotPlan(display: boolean, step = fractionStep) {
  const style = display ? "display" : "text";
  return bindSlot(layout(slotExpression(step.numerator), style), layout(slotExpression(""), style),
    layout(slotExpression(step.distributed), style), step);
}

function checkProjection(box: Box, expected: typeof fractionStep.numerator) {
  const actual = box.marks.filter(m => m.occurrence !== undefined);
  if (actual.length !== expected.row.length) throw new LayoutGap("slot", "Missing or extra numerator mark.");
  expected.row.forEach(({ occurrence, glyph }, i) => {
    const m = actual[i]!;
    if (m.occurrence !== occurrence || m.kind !== "glyph" || m.char !== glyph)
      throw new LayoutGap(occurrence, "Numerator ink disagrees with the ordered expression.");
  });
}

export function bindSlot(full: Box, released: Box, expanded: Box, step = fractionStep) {
  const { targets, intent } = verifyNumerator(step.bindings, step);
  checkProjection(full, step.numerator);
  checkProjection(expanded, step.distributed);
  const empty = remaining(released), end = remaining(expanded);
  const bar = full.marks.find(m => m.kind === "rule");
  if (!bar) throw new LayoutGap("slot", "Expected a fraction rule.");
  const lift = full.rise + bar.y + .25;
  const tracks: Track[] = [];
  for (const m of full.marks) {
    if (m.occurrence === undefined) {
      const releasedMark = empty.take(m, m.id);
      tracks.push({ m, role: "context", end: end.take(m, m.id), lifted: false,
        dx: releasedMark.x - m.x, dy: releasedMark.y - m.y, scale: stretch(m, releasedMark) });
      continue;
    }
    const ids = targets.get(m.occurrence);
    if (!ids) throw new LayoutGap(m.occurrence, "Unbound numerator occurrence.");
    const carried = { lifted: true, dx: 0, dy: -lift, scale: 1 };
    if (!ids.length) {
      tracks.push({ ...carried, m, role: "grouping", end: null });
    } else if (intent.sourceEntityIds.includes(m.occurrence)) {
      // The original visual instance carries the first descendant. The
      // second starts invisible at that same origin, above the other ink.
      const leader = end.take(m, intent.targetEntityIds[0]!);
      tracks.push({ ...carried, m, role: "factor", end: leader });
      tracks.push({ ...carried, m: { ...m, id: m.id + ".copy" }, role: "copy", leader,
        end: end.take(m, intent.targetEntityIds[1]!), height: glyphHeight(m),
        clearance: full.rise + m.y + .25 * m.size });
    } else {
      tracks.push({ ...carried, m, role: "retained", end: end.take(m, ids[0]!) });
    }
  }
  empty.check();
  end.check();
  const copy = tracks.find(track => track.role === "copy");
  if (!copy) throw new LayoutGap("slot", "No second factor bound to the numerator.");
  const box = { ...full, rise: full.rise + lift, marks: tracks.map(t => t.m) };
  return { box, tracks, copy };
}

function ease(p: number) {
  const t = Math.max(0, Math.min(1, p));
  return t * t * (3 - 2 * t);
}

function branch(track: Extract<Track, { role: "copy" }>, motion: KpLessonCanonicalDistributionMotionFrame) {
  const { m, leader, end } = track, t = motion.followerProgress;
  if (t === 1) return { x: end.x, y: end.y, stretch: 1, opacity: 1 };
  // Leave the moving first factor, clearing the intervening addend and
  // plus. Avoid painting two dark contours at a nearly coincident origin.
  const x = m.x + motion.leaderProgress * (leader.x - m.x);
  const y = m.y + motion.leaderProgress * (leader.y - m.y);
  const dx = ease(t) * (end.x - x);
  const dy = t * (end.y - y) - track.clearance * Math.sin(Math.PI * t);
  const separated = ease(Math.hypot(dx, dy) / track.height - .5);
  return { x: x + dx, y: y + dy, stretch: 1, opacity: motion.followerOpacity * separated };
}

export function sampleSlot(plan: ReturnType<typeof slotPlan>, progress: number) {
  // Reopen the slot before lowering the intact numerator. The vacancy is
  // a presentation state and never enters the distribution checker.
  const beat = progress * (stops.length - 1);
  const travel = beat <= 2 ? beat : Math.max(0, 2 * (3 - beat));
  const lift = ease(travel), release = ease(travel - 1);
  const motion = sampleKpLessonCanonicalDistributionMotion(beat - 3);
  const copy = branch(plan.copy, motion);
  return plan.tracks.map(track => {
    const { m, role, end } = track;
    if (progress <= restored) {
      const t = track.lifted ? lift : release;
      return { x: m.x + t * track.dx, y: m.y + t * track.dy,
        stretch: 1 + t * (track.scale - 1), opacity: role === "copy" ? 0 : 1 };
    }
    // Keep the scope of multiplication visible until the copy takes over.
    if (role === "grouping") return { x: m.x, y: m.y, stretch: 1, opacity: 1 - copy.opacity };
    if (role === "copy") return copy;
    const t = role === "factor" ? motion.leaderProgress : motion.addendReflowProgress;
    if (t === 1) return { x: end.x, y: end.y, stretch: stretch(m, end), opacity: 1 };
    return { x: m.x + t * (end.x - m.x), y: m.y + t * (end.y - m.y),
      stretch: 1 + t * (stretch(m, end) - 1), opacity: 1 };
  });
}
