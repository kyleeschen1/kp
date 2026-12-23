import { createKpNativeKatexTrackProjection } from "../../rendering/native-katex-track-projection.ts";
import { planKpEquationMotionPathBetweenPoints } from "../../rendering/equation-motion-path-planner.ts";
import type { KpEquationLayoutRect } from "../../rendering/equation-layout-types.ts";
import { renderCardFormula } from "../reading-cards/formula.ts";
import { mountCardNotation } from "../reading-cards/native.ts";
import { AlgebraGap, lines, type Cue } from "./score.ts";

function interval(p: number, a: number, b: number) {
  const u = Math.max(0, Math.min(1, (p - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
const center = (r: KpEquationLayoutRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

const operation = new Set(["minus-left", "take-left", "minus-right", "take-right", "minus-one", "one",
  "divisor-left", "divisor-right", "add-left", "undo-left", "add-right", "undo-right"]);

function movement(cue: Cue) {
  const action = cue.action;
  if (!action) throw new AlgebraGap("invalid-score", "A reading pause cannot own a transition.");
  return createKpNativeKatexTrackProjection({
    id: "isolate." + cue.id,
    project({ tracks, source, target }) {
      const cancelSum = cue.line === "twice" || (cue.line === "sixteen" && action === "reduce");
      const cancelFactor = cue.line === "eight";
      const arithmetic = cue.line === "balanced" || cue.line === "equal";
      const equality = tracks.find(track =>
        source.atoms.some(atom => atom.id === track.sourceAtomId && atom.semanticEntityId === "equals"));
      if (!equality) throw new AlgebraGap("missing-target", "A solve step needs its relation.");
      return tracks.map(track => {
        const from = source.atoms.find(a => a.id === track.sourceAtomId)?.semanticEntityId;
        const to = target.atoms.find(a => a.id === track.targetAtomId)?.semanticEntityId;
        // A pair of operations arrives together, after the equality makes
        // room. Remove cancelled terms before the survivors close the gap.
        if (track.lifecycle === "eliminate" || track.lifecycle === "introduce") {
          const leaving = track.lifecycle === "eliminate";
          // A new question has no mathematical continuity with the last
          // check. Exchange the complete statements in one frame. Apply
          // the same rule to the two *equal* numerical evaluations.
          if (action === "new-problem" || arithmetic) return {
            ...track, opacityScheduleAuthority: "semantic-choreography",
            sampleOpacityProgress: (p: number) => Number(p >= .5)
          };
          if (cancelSum || cancelFactor) {
            if (!leaving) {
              // Read the result beside the existing equals sign first.
              // Only then can the two travel together as the line shortens.
              const dx = equality.startPaintRect.left - equality.endPaintRect.left;
              const shift = (r: typeof track.endRect) => ({ ...r, left: r.left + dx });
              return { ...track, startRect: shift(track.endRect), startPaintRect: shift(track.endPaintRect),
                motionAxisConstraint: "horizontal", opacityScheduleAuthority: "semantic-choreography",
                sampleProgress: (p: number) => interval(p, .55, .94),
                sampleOpacityProgress: (p: number) => Number(p >= .28) };
            }
            // First resolve the arithmetic on the right. Hold the inverse
            // pair on the left long enough to see exactly what disappears.
            const left = cancelSum
              ? ["plus", "three", "minus-left", "take-left"]
              : ["base", "left-rule", "divisor-left"];
            if (from && left.includes(from)) return {
              ...track, opacityScheduleAuthority: "semantic-choreography",
              sampleOpacityProgress: (p: number) => interval(p, .35, .58)
            };
            return { ...track, opacityScheduleAuthority: "semantic-choreography",
              sampleOpacityProgress: (p: number) => Number(p >= .28) };
          }
          const stagger = action === "expand" && !leaving
            ? ["first", "times", "second", "again", "third", "last", "fourth"].indexOf(to ?? "") : -1;
          const start = leaving ? .06 : stagger >= 0 ? .42 + .065 * stagger : action === "balance" ? .52 : .69;
          return { ...track, opacityScheduleAuthority: "semantic-choreography",
            sampleOpacityProgress: (p: number) => interval(p, start, start + (stagger >= 0 ? .14 : .22)) };
        }
        const moving = cancelSum || cancelFactor ? [.55, .94] as const
          : action === "balance" ? [0, .5] as const
          : action === "raise" || action === "evaluate" ? [0, .94] as const
          : action === "expand" ? [.08, .42] as const : [.26, .69] as const;
        // In the inverse reading the exponent becomes the subject, while
        // the original base travels underneath it into the log subscript.
        const path = action !== "read-log" ? "direct"
          : from === "unknown" ? "arc-above" : from === "base" ? "arc-below" : "direct";
        const motionPath = planKpEquationMotionPathBetweenPoints({
          id: "isolate." + track.id, start: center(track.startPaintRect), end: center(track.endPaintRect),
          variants: [path], clearance: Math.max(track.startPaintRect.height, track.endPaintRect.height)
        }).selected;
        // Preserve the relation through paired operations and the single
        // role change. Withhold it when operands are being rebuilt.
        if (from === "equals" && to === "equals" && action === "new-problem")
          return { ...track, motionPath, sampleProgress: (p: number) => Number(p >= .5) };
        if (from === "equals" && to === "equals" && !arithmetic && !cancelSum && !cancelFactor &&
            action !== "balance" && action !== "raise" && action !== "evaluate")
          return { ...track, motionPath,
          samplePaintPresence: (p: number) => 1 - interval(p, 0, .07) + interval(p, .92, .99) };
        if (path !== "direct") return { ...track, motionPath,
          motionPathSampling: "canonical-clearance-lane",
          sampleProgress: (p: number) => interval(p, .07, .74) };
        return { ...track, motionPath, sampleProgress: (p: number) => interval(p, moving[0], moving[1]) };
      });
    }
  });
}

export function mountEquations(surface: HTMLElement, cues: readonly Cue[]) {
  const steps = new Map(cues.flatMap((cue, i) => cue.action ? [[cue.id, i] as const] : []));
  const notation = mountCardNotation(surface, {
    namespace: "isolate." + cues[0]!.id, steps: new Set(steps.keys()), Gap: AlgebraGap,
    pose(root, id, endpoint) {
      const i = steps.get(id)!;
      const line = cues[i - 1 + endpoint]!.line;
      const bars = line === "divide" || line === "halve" ? ["left-rule", "right-rule"] : undefined;
      renderCardFormula(root, [{ parts: lines[line] }], "isolate", AlgebraGap, bars);
      for (const symbol of root.querySelectorAll<HTMLElement>("[data-kp-semantic-entity-id]")) {
        const id = symbol.dataset["kpSemanticEntityId"]!;
        if (id === "unknown") symbol.dataset["cardInk"] = "variable";
        else if (operation.has(id)) symbol.dataset["cardInk"] = "operation";
      }
    },
    motion(id) { return { trackProjection: movement(cues[steps.get(id)!]!), relations: [] }; }
  });
  return {
    ...notation,
    draw(index: number, p: number) {
      const cue = cues[index]!;
      const step = cue.action ? cue.id : cues[index + 1]?.id;
      if (!step || !steps.has(step)) throw new AlgebraGap("missing-target", "A reading needs a native equation.");
      notation.render([step, cue.action ? p : 0]);
    }
  };
}
