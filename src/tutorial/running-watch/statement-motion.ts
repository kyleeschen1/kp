import { createKpNativeKatexTrackProjection } from "../../rendering/native-katex-track-projection.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { rateStops } from "./score.ts";
import { interval } from "./cancellation.ts";
import { endpointEquality, route } from "./quotient-motion.ts";

/** The original total keeps its parentheses as it moves to the right of
 * the subtraction. Put the relation back after both operands have arrived. */
export const incrementMotion = createKpNativeKatexTrackProjection({
  id: "watch.compare-totals",
  project({ tracks, target }) {
    return tracks.map(track => {
      const id = target.atoms.find(atom => atom.id === track.targetAtomId)?.semanticEntityId;
      if (id === "is") return { ...track, samplePaintPresence: endpointEquality };
      if (track.lifecycle === "eliminate" || track.lifecycle === "introduce") {
        const leaving = track.lifecycle === "eliminate";
        return { ...track, opacityScheduleAuthority: "semantic-choreography",
          sampleOpacityProgress: (p: number) => leaving ? interval(p, .08, .22) : interval(p, .7, .92) };
      }
      return { ...track, motionPath: route(track, "direct"), sampleProgress: (p: number) => interval(p, .22, .7) };
    });
  }
});

/** Open space before introducing all three primes as a single change.
 * Neither side is a rate until the other one is too. */
export const derivativeMotion = createKpNativeKatexTrackProjection({
  id: "watch.differentiate-both-totals",
  project({ tracks }) {
    return tracks.map(track => track.lifecycle === "introduce" ? {
      ...track, opacityScheduleAuthority: "semantic-choreography",
      sampleOpacityProgress: (p: number) => interval(p, .48, .7)
    } : { ...track, motionPath: route(track, "direct"), sampleProgress: (p: number) => interval(p, 0, .48) });
  }
});

/** Each substitution is an identity, including the intermediate reading
 * v(t) − F′(t−W). Keep the sign, the arguments and D′ in continuous paint. */
export const rateMotion = createKpNativeKatexTrackProjection({
  id: "watch.evaluate-both-derivatives",
  project({ tracks, source, target }) {
    return tracks.map(track => {
      const from = source.atoms.find(atom => atom.id === track.sourceAtomId)?.semanticEntityId;
      const to = target.atoms.find(atom => atom.id === track.targetAtomId)?.semanticEntityId;
      if (track.lifecycle === "eliminate" || track.lifecycle === "introduce") {
        const id = from ?? to;
        const change = id?.startsWith("now-") ? rateStops.right : rateStops.left;
        return { ...track, opacityScheduleAuthority: "semantic-choreography",
          sampleOpacityProgress: (p: number) => Number(p >= change) };
      }
      return { ...track, motionPath: route(track, "direct"), sampleProgress: (p: number) => interval(p, rateStops.left, .94) };
    });
  }
});

/** Keep h under a single growing rule. Move ΔF with the expanding bar
 * until the explicit difference has enough room to take its place. */
export const numeratorMotion = createKpNativeKatexTrackProjection({
  id: "watch.expand-the-distance",
  project({ tracks, source }) {
    const bar = tracks.find(t => t.paintKind === "rule" && t.lifecycle === "persist");
    if (!bar) throw new RunningWatchGap("missing-target", "The expansion needs the original fraction bar.");
    const start = bar.startPaintRect;
    const end = bar.endPaintRect;
    const dx = end.left + end.width / 2 - start.left - start.width / 2;
    const dy = end.top - start.top;
    const travel = (p: number) => interval(p, .2, .63);
    return tracks.map(track => {
      const id = source.atoms.find(atom => atom.id === track.sourceAtomId)?.semanticEntityId;
      if (track.lifecycle === "eliminate") {
        if (id === "gain") {
          const shift = (r: typeof start) => ({ ...r, left: r.left + dx, top: r.top + dy });
          const moved = { ...track, endRect: shift(track.startRect), endPaintRect: shift(track.startPaintRect) };
          return { ...moved, motionPath: route(moved, "direct"), sampleProgress: travel,
            opacityScheduleAuthority: "semantic-choreography", sampleOpacityProgress: (p: number) => interval(p, .63, .72) };
        }
        return { ...track, opacityScheduleAuthority: "semantic-choreography",
          sampleOpacityProgress: (p: number) => interval(p, .02, .19) };
      }
      if (track.lifecycle === "introduce") return {
        ...track, opacityScheduleAuthority: "semantic-choreography", sampleOpacityProgress: (p: number) => interval(p, .72, .87)
      };
      return { ...track, motionPath: route(track, "direct"), sampleProgress: travel };
    });
  }
});

/** Keep the graph labels in the lead. Form the two grouped distances
 * around them, then state the equality once both groups are complete. */
export const gatherMotion = createKpNativeKatexTrackProjection({
  id: "watch.assemble-the-minutes",
  project({ tracks, target }) {
    return tracks.map(track => {
      const id = target.atoms.find(atom => atom.id === track.targetAtomId)?.semanticEntityId;
      if (track.lifecycle === "introduce") return {
        ...track, opacityScheduleAuthority: "semantic-choreography",
        sampleOpacityProgress: (p: number) => id === "is" ? interval(p, .9, .96) : interval(p, .76, .9)
      };
      return { ...track, sampleProgress: (p: number) => interval(p, 0, .76) };
    });
  }
});

/** The old grouped plus and its parentheses must leave at the same
 * instant as the second minus arrives. A lone +C would reverse the claim. */
export const distributeMotion = createKpNativeKatexTrackProjection({
  id: "watch.subtract-the-entire-old-minute",
  project({ tracks, source, target }) {
    const plus = tracks.find(t => source.atoms.some(atom =>
      atom.id === t.sourceAtomId && atom.semanticEntityId === "join-old"));
    if (!plus) throw new RunningWatchGap("missing-target", "The outgoing sum needs a plus sign.");
    const move = (p: number) => interval(p, .4, .89);
    const swap = (p: number) => Number(p >= .4);
    return tracks.map(track => {
      const id = target.atoms.find(atom => atom.id === track.targetAtomId)?.semanticEntityId;
      if (track.lifecycle === "introduce" && id === "take-common") {
        // The new minus takes the plus's place before the line contracts.
        const dx = plus.startPaintRect.left + plus.startPaintRect.width / 2 -
          track.startPaintRect.left - track.startPaintRect.width / 2;
        const startRect = { ...track.startRect, left: track.startRect.left + dx };
        const startPaintRect = { ...track.startPaintRect, left: track.startPaintRect.left + dx };
        const moved = { ...track, startRect, startPaintRect };
        return { ...moved, motionPath: route(moved, "direct"), sampleProgress: move,
          opacityScheduleAuthority: "semantic-choreography", sampleOpacityProgress: swap };
      }
      if (track.lifecycle === "eliminate") return {
        ...track, opacityScheduleAuthority: "semantic-choreography", sampleOpacityProgress: swap
      };
      return { ...track, motionPath: route(track, "direct"), sampleProgress: move };
    });
  }
});
