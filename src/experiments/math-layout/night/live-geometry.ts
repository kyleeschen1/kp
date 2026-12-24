import { numerator } from "../cases.ts";
import { layout, LayoutGap } from "../layout.ts";
import { restored, type slotPlan, type sampleSlot } from "../slot-motion.ts";

type Plan = ReturnType<typeof slotPlan>;
type Poses = ReturnType<typeof sampleSlot>;
export type Destination = "source" | "first" | "second";

export function geometryFor(plan: Plan) {
  const bar = plan.tracks.findIndex(t => t.m.kind === "rule");
  const leader = plan.tracks.findIndex(t => t.role === "factor");
  const copy = plan.tracks.indexOf(plan.copy);
  const rule = plan.tracks[bar]?.m;
  const a = plan.tracks[leader];
  if (rule?.kind !== "rule" || a?.role !== "factor" || a.m.kind !== "glyph" || copy === -1)
    throw new LayoutGap("guides", "Expected the checked factor pair and its fraction rule.");
  const letter = layout(a.m.char, "text");
  const face = a.m.face;
  const top = layout(numerator, "text");
  const positions = { source: a.m, first: a.end, second: plan.copy.end };
  const bounds = (point: { x: number; y: number }) => ({
    x: point.x, y: point.y - letter.rise, width: letter.width, height: letter.rise + letter.depth
  });

  return (selection: Destination, progress: number, poses: Poses) => {
    const index = selection === "second" ? copy : leader;
    const pose = poses[index]!, track = plan.tracks[index]!, line = poses[bar]!;
    const target = positions[selection];
    if (!target.occurrence || !a.m.occurrence || !track.m.occurrence)
      throw new LayoutGap(track.m.id, "Missing factor occurrence.");
    const visible = pose.opacity > 0;
    const location = progress === .5 ? "Released" :
      progress > 0 && progress < restored ? "Lifted" : progress > restored && progress < 1 ? "Branching" : "Placed";
    return {
      location, target, visible, pose, live: bounds(pose), endpoint: bounds(target),
      bar: { x: line.x, y: line.y, width: rule.width * line.stretch },
      // The dashed allocation follows the actual bar. It stays in the
      // fraction when the material lifts. At Release only the bottom sets it.
      slot: { x: line.x, y: a.m.y - top.rise, width: rule.width * line.stretch, height: top.rise + top.depth },
      source: a.m.occurrence, occurrence: target.occurrence, instance: track.m.id, face
    };
  };
}
