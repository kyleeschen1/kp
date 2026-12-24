import { sampleKpLessonCanonicalDistributionMotion, type KpLessonCanonicalDistributionMotionFrame }
  from "../../animation/distribution-motion-profile.ts";
import type { Mark } from "./layout.ts";
import type { slotPlan } from "./slot-motion.ts";

export const stops = ["Original", "Hold", "Release", "Restore", "Distribute"] as const;
export const restored = stops.indexOf("Restore") / (stops.length - 1);

export function stretch(m: Mark, target: Mark) {
  return m.kind === "rule" && target.kind === "rule" ? target.width / m.width : 1;
}

function ease(p: number) {
  const t = Math.max(0, Math.min(1, p));
  return t * t * (3 - 2 * t);
}

type Location={x:number;y:number};
export type FactorBranch={m:Location;leader:Location;end:Location;clearance:number;height:number};
export function branch(track:FactorBranch,motion:KpLessonCanonicalDistributionMotionFrame) {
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
