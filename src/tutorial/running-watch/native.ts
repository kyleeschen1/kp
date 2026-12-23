import { mountCardNotation, type CardInkFrame } from "../reading-cards/native.ts";
import { boundsMotion, divideMotion, limitMotion, recoverMotion } from "./quotient-motion.ts";
import {
  derivativeMotion, distributeMotion, gatherMotion, incrementMotion, numeratorMotion, rateMotion
} from "./statement-motion.ts";
import { returnToOverlap } from "./cancellation.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { notationMoment, putFormula, transitions, type NotationStep } from "./notation.ts";
import type { WatchFrame } from "./score.ts";

export type WatchInkFrame = CardInkFrame;

// All fixed motions are explicitly declared. The cancellation alone needs
// an additional measured target in the current graph.
const motion = {
  measure: gatherMotion,
  gather: gatherMotion, distribute: distributeMotion, add: incrementMotion,
  divide: divideMotion, write: numeratorMotion, approach: limitMotion, recover: recoverMotion,
  bounds: boundsMotion, primes: derivativeMotion, rates: rateMotion, transfer: rateMotion
} satisfies Record<Exclude<NotationStep, "cancel">, ReturnType<typeof returnToOverlap>>;

/** This host supplies the annotated native poses, including the graph labels.
 * The reader's measured compositor owns every atom, path and endpoint handoff. */
export function mountWatchNotation(surface: HTMLElement, steps: readonly NotationStep[]) {
  // The cancellation flies back to the native C on the graph. A reader can
  // recall that result from a different passage, without playing the split.
  const poses = new Set(steps);
  if (poses.has("cancel")) poses.add("gather");
  const notation = mountCardNotation(surface, {
    steps: poses, namespace: "watch", Gap: RunningWatchGap,
    pose: (root, name, i) => putFormula(root, transitions[name][i]),
    motion(name, stage) {
      const projection = () => {
        if (name !== "cancel") return motion[name];
        const common = stage("gather")?.querySelector<HTMLElement>('[data-origin="common"]');
        if (!common) throw new RunningWatchGap("missing-target", "Cancellation requires the shared region on the graph.");
        return returnToOverlap(common);
      };
      return {
        trackProjection: projection(),
        relations: name === "gather" ? [{
            id: "shared-distance", relation: "split", sourceEntityIds: ["common"],
            targetEntityIds: ["new-common", "old-common"]
          }] : name === "approach" ? [{
            id: "same-instant", relation: "split", sourceEntityIds: ["x"],
            targetEntityIds: ["limit-x", "point"]
          }] : []
      };
    }
  });
  return {
    ...notation,
    render(frame: WatchFrame, measurement?: number) {
      return notation.render(measurement === undefined ? notationMoment(frame) : ["measure", measurement]);
    }
  };
}
