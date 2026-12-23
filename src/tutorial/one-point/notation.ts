import { invalidateKpNativeKatexMotionPath } from "../../rendering/native-katex-paint-geometry.ts";
import { createKpNativeKatexTrackProjection } from "../../rendering/native-katex-track-projection.ts";
import { documentPassageCadence } from "../../reader/preparation/document-passage-cadence.ts";
import { renderCardFormula } from "../reading-cards/formula.ts";
import { mountCardNotation } from "../reading-cards/native.ts";
import { interval, notationTiming } from "../isolate-x/clock.ts";
import { movement } from "../isolate-x/notation.ts";
import { lesson } from "../isolate-x/score.ts";
import { logReading } from "../isolate-x/pointing.ts";
import { formulas, type Formula } from "./formulas.ts";
import { GrowthGap } from "./model.ts";

const from = {
  cancel: "write", combine: "cancel", target: "combine", log: "target", crossing: "log"
} as const satisfies Record<Exclude<Formula, "write">, Formula>;
type Step = keyof typeof from;
export const inverse = logReading(lesson);

function choreography(step: Step, height: number) {
  if (step === "log") {
    // The same exponent rises above the equality and the base travels
    // under it, measured on r and t instead of the original 2 and x.
    const timing = notationTiming(inverse.before, inverse.step, documentPassageCadence(height).act);
    return movement(inverse.step, timing);
  }
  return createKpNativeKatexTrackProjection({
    id: "one-point." + step,
    project({ tracks, target }) {
      return tracks.map(track => {
        // Clear redundant factors before the surviving factors move.
        // Finish assembling the new base before admitting the target.
        if (track.lifecycle === "eliminate" || track.lifecycle === "introduce") {
          const leaving = track.lifecycle === "eliminate";
          const base = step === "target" && target.atoms.some(a => a.id === track.targetAtomId && a.semanticEntityId === "base");
          // A factor being renamed has no physical journey through the
          // chart. Keep its appearance on the measured equation baseline.
          const fixed = leaving
            ? { endRect: track.startRect, endPaintRect: track.startPaintRect }
            : { startRect: track.endRect, startPaintRect: track.endPaintRect };
          return { ...invalidateKpNativeKatexMotionPath(track), ...fixed, motionAxisConstraint: "horizontal",
            opacityScheduleAuthority: "semantic-choreography",
            sampleOpacityProgress: (p: number) => leaving ? interval(p, .05, .38)
              : base ? interval(p, .4, .62) : interval(p, step === "crossing" ? .4 : .6, .96) };
        }
        return { ...track, sampleProgress: (p: number) => interval(p,
          step === "crossing" ? 0 : .32, step === "cancel" ? .9 : .72) };
      });
    }
  });
}

export function growthNotation(surface: HTMLElement) {
  const steps: ReadonlySet<Step> = new Set(["cancel", "combine", "target", "log", "crossing"]);
  return mountCardNotation(surface, {
    namespace: "one-point", steps, Gap: GrowthGap,
    pose(root, step, endpoint) {
      const id = endpoint ? step : from[step];
      renderCardFormula(root, [{ parts: formulas[id] }], "one-point", GrowthGap);
    },
    motion(step) {
      return { trackProjection: choreography(step, surface.ownerDocument.defaultView!.innerHeight), relations: [] };
    }
  });
}
