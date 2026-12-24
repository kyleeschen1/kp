import { sampleKpLessonCanonicalDistributionMotion } from "../../../animation/distribution-motion-profile.ts";
import { planKpEquationMotionPathBetweenPoints, sampleKpEquationMotionPath } from "../../../rendering/equation-motion-path-planner.ts";
import { layout, LayoutGap, type Box, type Mark } from "../layout.ts";
import { verifyWhole, wholeAfter, wholeBefore, wholeBindings } from "./whole-step.ts";

function endpoints(box: Box, width: number) {
  const marks = new Map<string, Mark>();
  for (const mark of box.marks) {
    let name = mark.occurrence;
    if (mark.kind === "rule") {
      const path = mark.id.slice(0, -".bar".length);
      const top = box.marks.find(m => m.id.startsWith(path + ".top."))?.occurrence;
      const bottom = box.marks.find(m => m.id.startsWith(path + ".bottom."))?.occurrence;
      if (!top || !top.endsWith(".top") || top.slice(0,-4) + ".bottom" !== bottom)
        throw new LayoutGap(path, "Fraction children must belong to the same quotient.");
      name = top.slice(0,-4) + ".bar";
    }
    if (!name || marks.has(name)) throw new LayoutGap(mark.id, "Expected one mark per bound occurrence.");
    marks.set(name, { ...mark, x: mark.x + (width - box.width) / 2 });
  }
  return marks;
}

export function wholePlan(bindings = wholeBindings) {
  const verified = verifyWhole(bindings);
  const before = layout(wholeBefore), after = layout(wholeAfter);
  const width = Math.max(before.width, after.width);
  const source = endpoints(before,width), target = endpoints(after,width);
  const tracks = verified.bindings.map(edge => {
    const from = source.get(edge.from);
    const to = edge.to ? target.get(edge.to) : undefined;
    if (!from || (edge.to !== null && !to) ||
        (to && (from.kind !== to.kind || from.size !== to.size ||
        (from.kind === "glyph" && to.kind === "glyph" && from.char !== to.char) ||
        (from.kind === "rule" && to.kind === "rule" && from.width !== to.width))))
      throw new LayoutGap(edge.from, "Ink differs from the bound quotient.");
    if (edge.to) target.delete(edge.to);
    return { ...edge, mark: { ...from, id: edge.bundle + "." + edge.from },
      dx: to ? to.x - from.x : 0, dy: to ? to.y - from.y : 0 };
  });
  if (target.size || new Set(tracks.map(t => t.from)).size !== source.size)
    throw new LayoutGap("whole", "Unclaimed endpoint material.");
  const travel = (bundle: "first" | "second") => {
    const group = tracks.filter(t => t.bundle === bundle);
    const first = group[0]!;
    if (group.some(t => Math.abs(t.dx - first.dx) > 1e-8 || Math.abs(t.dy - first.dy) > 1e-8))
      throw new LayoutGap(bundle, "This quotient needs a shape change.");
    return { x: first.dx, y: first.dy };
  };
  const first = travel("first"), second = travel("second");
  // The complete quotient crosses the addend and plus. Use the existing
  // coherent-fraction route in em, with one displacement for all children.
  const clearance = 1.6 * (before.rise + before.depth);
  const path = planKpEquationMotionPathBetweenPoints({ id: "layout.quotient", start: { x: 0, y: 0 },
    end: second, clearance, variants: ["arc-above"], moverRadius: 0 }).selected;
  const branch = { ...path, control: { ...path.control, x: second.x * .75 } };
  const box: Box = { width, rise: Math.max(before.rise,after.rise) + clearance / 2,
    depth: Math.max(before.depth,after.depth), marks: tracks.map(t => t.mark) };
  return { tracks, box, first, branch, verified };
}

export function wholeFrame(plan: ReturnType<typeof wholePlan>, progress: number) {
  const motion = sampleKpLessonCanonicalDistributionMotion(progress);
  const first = { x: plan.first.x * motion.leaderProgress, y: plan.first.y * motion.leaderProgress };
  const second = sampleKpEquationMotionPath(plan.branch, motion.followerProgress);
  return plan.tracks.map(track => {
    if (track.bundle === "first") return { ...first, opacity: 1 };
    if (track.bundle === "second") return { ...second, opacity: motion.followerOpacity };
    const t = motion.addendReflowProgress;
    return { x: track.dx * t, y: track.dy * t, opacity: track.member === "group" ? 1 - motion.followerOpacity : 1 };
  });
}
