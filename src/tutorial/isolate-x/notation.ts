import { createKpNativeKatexTrackProjection } from "../../rendering/native-katex-track-projection.ts";
import type { KpNativeKatexPaintMeasuredSceneTrack } from "../../rendering/native-katex-base-scene-plan.ts";
import { planKpEquationMotionPathBetweenPoints } from "../../rendering/equation-motion-path-planner.ts";
import type { KpEquationLayoutRect } from "../../rendering/equation-layout-types.ts";
import { renderCardFormula } from "../reading-cards/formula.ts";
import { mountCardNotation } from "../reading-cards/native.ts";
import { AlgebraGap, partsOf, type Cue, type Line } from "./score.ts";
import { interval, practiceWindow, type lessonClock, type notationTiming } from "./clock.ts";

const center = (r: KpEquationLayoutRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

const operation = new Set(["minus-left", "take-left", "minus-right", "take-right", "minus-one", "one",
  "divisor-left", "divisor-right", "add-left", "undo-left", "add-right", "undo-right"]);

// Move a whole operand by one measured distance. A fraction needs the
// open space below the equation so its numerator stays clear of the prose.
function replacementTravel(tracks: readonly KpNativeKatexPaintMeasuredSceneTrack[], downward: boolean) {
  const outgoing = tracks.filter(t => t.lifecycle === "eliminate").map(t => t.startPaintRect);
  const incoming = tracks.filter(t => t.lifecycle === "introduce").map(t => t.endPaintRect);
  if (!outgoing.length || !incoming.length)
    throw new AlgebraGap("missing-target", "A replacement needs both old and new ink.");
  const bottom = (rects: KpEquationLayoutRect[]) => Math.max(...rects.map(r => r.top + r.height));
  const top = (rects: KpEquationLayoutRect[]) => Math.min(...rects.map(r => r.top));
  return 1.35 * (downward ? bottom(incoming) - top(outgoing) : top(incoming) - bottom(outgoing));
}

const exchangeBoth = (p: number) => interval(p, .34, .66);

export function movement(cue: Cue, timing: ReturnType<typeof notationTiming>) {
  const action = cue.action;
  if (!action) throw new AlgebraGap("invalid-score", "A reading pause cannot own a transition.");
  return createKpNativeKatexTrackProjection({
    id: "isolate." + cue.id,
    project({ tracks, source, target }) {
      const cancelSum = action === "cancel-sum";
      const cancelFactor = action === "cancel-factor";
      const arithmetic = action === "evaluate-both";
      const question = action === "new-problem";
      const equality = tracks.find(track =>
        source.atoms.some(atom => atom.id === track.sourceAtomId && atom.semanticEntityId === "equals"));
      if (!equality) throw new AlgebraGap("missing-target", "A solve step needs its relation.");
      const travel = question || arithmetic || cancelFactor || cancelSum
        ? replacementTravel(tracks, cancelFactor) : 0;
      if (question && tracks.some(t => t.lifecycle !== "introduce" && t.lifecycle !== "eliminate"))
        throw new AlgebraGap("invalid-score", "An independent question cannot inherit ink from its predecessor.");
      return tracks.map(track => {
        const from = source.atoms.find(a => a.id === track.sourceAtomId)?.semanticEntityId;
        const to = target.atoms.find(a => a.id === track.targetAtomId)?.semanticEntityId;
        // A pair of operations arrives together, after the equality makes
        // room. Remove cancelled terms before the survivors close the gap.
        if (track.lifecycle === "eliminate" || track.lifecycle === "introduce") {
          const leaving = track.lifecycle === "eliminate";
          if (question) {
            // Leave the stage empty for the invitation between problems.
            // Never present the completed check as the learner's assignment.
            const exchangeQuestion = leaving ? (p: number) => interval(p, 0, practiceWindow.withdraw)
              : (p: number) => interval(p, practiceWindow.introduce, practiceWindow.settled);
            const shift = (r: KpEquationLayoutRect) => ({ ...r, top: r.top + (leaving ? travel : -travel) });
            return {
              ...track, ...(leaving
                ? { endRect: shift(track.startRect), endPaintRect: shift(track.startPaintRect) }
                : { startRect: shift(track.endRect), startPaintRect: shift(track.endPaintRect) }),
              opacityScheduleAuthority: "semantic-choreography",
              sampleProgress: exchangeQuestion, sampleOpacityProgress: exchangeQuestion
            };
          }
          if (arithmetic || cancelSum || cancelFactor) {
            if (!leaving && arithmetic) return { ...track, opacityScheduleAuthority: "semantic-choreography",
              sampleOpacityProgress: exchangeBoth };
            if (!leaving) {
              // Read the result beside the existing equals sign first.
              // Only then can the two travel together as the line shortens.
              const dx = equality.startPaintRect.left - equality.endPaintRect.left;
              const shift = (r: typeof track.endRect) => ({ ...r, left: r.left + dx });
              return { ...track, startRect: shift(track.endRect), startPaintRect: shift(track.endPaintRect),
                motionAxisConstraint: "horizontal", opacityScheduleAuthority: "semantic-choreography",
                sampleProgress: (p: number) => interval(p, .55, .94),
                sampleOpacityProgress: (p: number) => interval(p, .18, .38) };
            }
            // First resolve the arithmetic on the right. Hold the inverse
            // pair on the left long enough to see exactly what disappears.
            const left = cancelSum
              ? ["plus", "three", "minus-left", "take-left"]
              : ["base", "left-rule", "divisor-left"];
            if (!arithmetic && from && left.includes(from)) return {
              ...track, opacityScheduleAuthority: "semantic-choreography",
              sampleOpacityProgress: (p: number) => interval(p, .35, .58)
            };
            // Move the entire old operand clear of the stationary answer.
            const lift = (r: KpEquationLayoutRect) => ({ ...r, top: r.top + travel });
            return { ...track, endRect: lift(track.startRect), endPaintRect: lift(track.startPaintRect),
              opacityScheduleAuthority: "semantic-choreography",
              sampleProgress: (p: number) => arithmetic ? interval(p, .1, .5) : interval(p, .02, .24),
              sampleOpacityProgress: arithmetic ? exchangeBoth : (p: number) => interval(p, .16, .4) };
          }
          return { ...track, opacityScheduleAuthority: "semantic-choreography",
            sampleOpacityProgress: timing.presence(leaving, leaving ? from : to) };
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
        if (from === "equals" && to === "equals" && timing.relation)
          return { ...track, motionPath, sampleProgress: timing.body, samplePaintPresence: timing.relation };
        if (path !== "direct") return { ...track, motionPath,
          motionPathSampling: "canonical-clearance-lane",
          sampleProgress: (p: number) => interval(timing.body(p), .07, .74) };
        return { ...track, motionPath, sampleProgress: (p: number) => interval(timing.body(p), moving[0], moving[1]) };
      });
    }
  });
}

export function drawLine(root: HTMLElement, line: Line, namespace: string) {
  const bars = line === "divide" || line === "halve" ? ["left-rule", "right-rule"] : undefined;
  renderCardFormula(root, [{ parts: partsOf(line) }], namespace, AlgebraGap, bars);
  for (const symbol of root.querySelectorAll<HTMLElement>("[data-kp-semantic-entity-id]")) {
    const id = symbol.dataset["kpSemanticEntityId"]!;
    if (id === "unknown") symbol.dataset["cardInk"] = "variable";
    else if (operation.has(id)) symbol.dataset["cardInk"] = "operation";
  }
}

export function mountEquations(surface: HTMLElement, clock: ReturnType<typeof lessonClock>) {
  const cues = clock.rows.map(row => row.cue);
  const steps = new Map(cues.flatMap((cue, i) => cue.action ? [[cue.id, i] as const] : []));
  const notation = mountCardNotation(surface, {
    namespace: "isolate." + cues[0]!.id, steps: new Set(steps.keys()), Gap: AlgebraGap,
    pose(root, id, endpoint) {
      const i = steps.get(id)!;
      const line = cues[i - 1 + endpoint]!.line;
      drawLine(root, line, "isolate");
    },
    motion(id) {
      const { cue, timing } = clock.rows[steps.get(id)!]!;
      return { trackProjection: movement(cue, timing), relations: [] };
    }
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
