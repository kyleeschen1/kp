import { createKpNativeKatexTrackProjection } from "../../rendering/native-katex-track-projection.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";

export function interval(p: number, a: number, b: number) {
  const u = Math.max(0, Math.min((p - a) / (b - a), 1));
  return u * u * (3 - 2 * u);
}

/** Reverse the original split spatially. The two signed occurrences meet
 * inside the actual shared region before the surviving expression compacts. */
export function returnToOverlap(origin: HTMLElement) {
  return createKpNativeKatexTrackProjection({
    id: "watch.return-to-common-distance",
    project({ source, tracks }) {
      const label = origin.getBoundingClientRect();
      const stage = source.stage.getBoundingClientRect();
      const x = label.left + label.width / 2 - stage.left;
      const y = label.top + label.height / 2 - stage.top;
      const ends = new Map([["new-common", -1.3], ["take-common", 0], ["old-common", 1.3]]);
      const projected = tracks.map(track => {
        const id = source.atoms.find(atom => atom.id === track.sourceAtomId)?.semanticEntityId;
        if (!id || track.lifecycle !== "eliminate") return {
          ...track, sampleProgress: (p: number) => interval(p, .34, .92)
        };
        const offset = ends.get(id);
        if (offset === undefined) return { ...track, sampleOpacityProgress: (p: number) => interval(p, .04, .32) };
        ends.delete(id);
        const rect = track.startPaintRect;
        const dx = x + label.width * offset - (rect.left + rect.width / 2);
        const dy = y - (rect.top + rect.height / 2);
        const shift = (r: typeof rect) => ({ ...r, left: r.left + dx, top: r.top + dy });
        return { ...track, endRect: shift(track.startRect), endPaintRect: shift(rect),
          sampleProgress: (p: number) => interval(p, 0, .62),
          sampleOpacityProgress: (p: number) => interval(p, .65, .94)
        };
      });
      if (ends.size || !label.width) throw new RunningWatchGap("missing-target", "Shared-distance cancellation lost its two signed copies.");
      return projected;
    }
  });
}
