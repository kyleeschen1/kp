import { RunningWatchGap } from "../ftc-running-watch.ts";
import { createKpNativeKatexTrackProjection } from "../../rendering/native-katex-track-projection.ts";
import { interval } from "./cancellation.ts";
import { planKpEquationMotionPathBetweenPoints } from "../../rendering/equation-motion-path-planner.ts";
import type { KpEquationLayoutRect } from "../../rendering/equation-layout-types.ts";
import type { KpNativeKatexPaintMeasuredSceneTrack } from "../../rendering/native-katex-base-scene-plan.ts";

export function route(track: KpNativeKatexPaintMeasuredSceneTrack, variant: "direct" | "arc-above" | "arc-below", clearance = track.startPaintRect.height) {
  const center = (r: KpEquationLayoutRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  return planKpEquationMotionPathBetweenPoints({
    id: `watch.${track.id}`, start: center(track.startPaintRect), end: center(track.endPaintRect),
    variants: [variant], clearance
  }).selected;
}

// Distinguish a true statement from the parts of a new one in transit.
export const endpointEquality = (p: number) => 1 - interval(p, 0, .07) + interval(p, .92, .96);

/** Complete each bound's travel before its function and parentheses
 * enclose it. The bottom expression stays together and arrives second. */
export const boundsMotion = createKpNativeKatexTrackProjection({
  id: "watch.bound-into-evaluation",
  project({ tracks, target }) {
    const lower = new Set(["start", "offset", "duration"]);
    const first = new Set(["now-function", "right-open", "right-close"]);
    return tracks.map(track => {
      const id = target.atoms.find(atom => atom.id === track.targetAtomId)?.semanticEntityId;
      if (id === "is") return { ...track, samplePaintPresence: endpointEquality };
      if (track.lifecycle === "eliminate")
        return { ...track, sampleOpacityProgress: (p: number) => interval(p, .09, .18) };
      if (track.lifecycle === "introduce") return {
        ...track, sampleOpacityProgress: (p: number) =>
          id && first.has(id) ? interval(p, .42, .58) : interval(p, .79, .92)
      };
      const later = !!id && lower.has(id);
      return { ...track, motionPath: route(track, "direct"),
        sampleProgress: (p: number) => later ? interval(p, .25, .79) : interval(p, .12, .42) };
    });
  }
});

/** F(x) survives as a group. Introduce the prime once it is in place.
 * Without the pause in equality, a reader could see F(x) = v(x). */
export const recoverMotion = createKpNativeKatexTrackProjection({
  id: "watch.enclosure-change",
  project({ tracks, target }) {
    return tracks.map(track => {
      const id = target.atoms.find(atom => atom.id === track.targetAtomId)?.semanticEntityId;
      if (id === "is") return { ...track, samplePaintPresence: endpointEquality };
      if (track.lifecycle === "eliminate") return {
        ...track, opacityScheduleAuthority: "semantic-choreography", sampleOpacityProgress: (p: number) => interval(p, .07, .22)
      };
      if (track.lifecycle === "introduce") return {
        ...track, opacityScheduleAuthority: "semantic-choreography", sampleOpacityProgress: (p: number) => interval(p, .78, .92)
      };
      return { ...track, motionPath: route(track, "direct"), sampleProgress: (p: number) => interval(p, .22, .78) };
    });
  }
});

/** A paused formula should not read ΔF = h or present a finite average
 * as an instantaneous speed. Separate departure, construction and claim. */
export const divideMotion = createKpNativeKatexTrackProjection({
  id: "watch.distance-over-width",
  project({ tracks, source, target }) {
    return tracks.map(track => {
      const from = source.atoms.find(atom => atom.id === track.sourceAtomId)?.semanticEntityId;
      const to = target.atoms.find(atom => atom.id === track.targetAtomId)?.semanticEntityId;
      if (track.lifecycle === "eliminate") return {
        ...track, sampleOpacityProgress: (p: number) => interval(p, 0, .2)
      };
      if (track.lifecycle === "introduce") return {
        ...track, sampleOpacityProgress: (p: number) => to === "bar"
          ? interval(p, .3, .5) : interval(p, .72, .97)
      };
      return { ...track, motionPath: route(track, from === "h" ? "arc-below" : "direct"),
        sampleProgress: (p: number) => from === "h" ?
          interval(p, .13, .72) : interval(p, .19, .55) };
    });
  }
});

export const limitMotion = createKpNativeKatexTrackProjection({
  id: "watch.limit-before-rate",
  project({ tracks, target }) {
    const bar = tracks.find(t => t.paintKind === "rule");
    if (!bar) throw new RunningWatchGap("missing-target", "The limit needs its native quotient rule.");
    const numerator = tracks.filter(t => t.lifecycle !== "introduce" && t.startPaintRect.top < bar.startPaintRect.top);
    if (!numerator.length) throw new RunningWatchGap("missing-target", "No numerator above the quotient rule.");
    const line = Math.max(...numerator.map(t => t.startPaintRect.height));
    return tracks.map(track => {
      const id = target.atoms.find(atom => atom.id === track.targetAtomId)?.semanticEntityId;
      if (id === "is") return { ...track, opacityScheduleAuthority: "semantic-choreography",
        sampleOpacityProgress: (p: number) => interval(p, .92, .96) };
      if (id === "limit") return { ...track, sampleOpacityProgress: (p: number) => interval(p, .08, .36) };
      if (id === "point") return { ...track, motionPath: route(track, "arc-above", line),
        motionPathSampling: "canonical-clearance-lane", sampleProgress: (p: number) => interval(p, .09, .88) };
      if (track.lifecycle === "introduce") return {
        ...track, sampleOpacityProgress: (p: number) => interval(p, .75, .92)
      };
      // Keep the quotient intact while the second copy of x travels.
      return { ...track, motionPath: route(track, "direct"), sampleProgress: (p: number) => interval(p, .3, .69) };
    });
  }
});
