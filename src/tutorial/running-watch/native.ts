import { syncKpEquationMaterialLayer } from "../../rendering/equation-material-layer-dom.ts";
import { createKpEquationFontReadiness } from "../../rendering/equation-font-readiness.ts";
import { observeKpNativeKatexRenderedScene } from "../../rendering/native-katex-rendered-scene.ts";
import {
  compileKpCanonicalNativeKatexScenePlan, createKpCanonicalNativeKatexSceneSession,
  type KpNativeKatexSceneTrackFrame
} from "../../rendering/native-katex-scene-compositor.ts";
import { boundsMotion, divideMotion, limitMotion, recoverMotion } from "./quotient-motion.ts";
import {
  derivativeMotion, distributeMotion, gatherMotion, incrementMotion, numeratorMotion, rateMotion
} from "./statement-motion.ts";
import { returnToOverlap } from "./cancellation.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { notationMoment, putFormula, transitions, type NotationStep } from "./notation.ts";
import type { WatchFrame } from "./score.ts";

type Session = {
  session: ReturnType<typeof createKpCanonicalNativeKatexSceneSession>["session"];
  links: ReturnType<typeof compileKpCanonicalNativeKatexScenePlan>["handoffCorrelations"];
};
export type WatchInkFrame = Pick<Session, "links"> & { frames: readonly KpNativeKatexSceneTrackFrame[] };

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
  const doc = surface.ownerDocument;
  // The cancellation flies back to the native C on the graph. A reader can
  // recall that result from a different passage, without playing the split.
  const poses = new Set(steps);
  if (poses.has("cancel")) poses.add("gather");
  const scenes = new Map([...poses].map(name => {
    const stage = doc.createElement("div");
    stage.className = "rw-scene";
    stage.dataset["step"] = name;
    const roots = transitions[name].map((formula, i) => {
      const root = doc.createElement("div");
      root.className = "rw-pose";
      root.dataset["endpoint"] = i === 0 ? "source" : "target";
      putFormula(root, formula);
      stage.append(root);
      return root;
    });
    const layer = doc.createElement("div");
    layer.dataset["kpEditorEquationMaterialLayer"] = "";
    stage.append(layer);
    surface.append(stage);
    return [name, { stage, roots }] as const;
  }));
  const fonts = createKpEquationFontReadiness(doc, surface);
  const sessions = new Map<NotationStep, Session>();
  let active: NotationStep | undefined;
  let last: number | undefined;
  let ink: WatchInkFrame | undefined;
  function prepare(name: NotationStep) {
    const previous = sessions.get(name);
    if (previous) return previous;
    const scene = scenes.get(name);
    if (!scene) throw new RunningWatchGap("missing-target", `Missing watch transition ${name}.`);
    try {
      const observe = (endpoint: "source" | "target") => observeKpNativeKatexRenderedScene({
        stage: scene.stage, endpoint, root: scene.roots[endpoint === "source" ? 0 : 1]!,
        fontReadiness: fonts, includeHiddenPaint: true,
        semanticEntityId: `watch.${name}`, presentationGroupId: `group.watch.${name}`
      });
      const projection = () => {
        if (name !== "cancel") return motion[name];
        const common = scenes.get("gather")?.stage.querySelector<HTMLElement>('[data-origin="common"]');
        if (!common) throw new RunningWatchGap("missing-target", "Cancellation requires the shared region on the graph.");
        return returnToOverlap(common);
      };
      const plan = compileKpCanonicalNativeKatexScenePlan({
        source: observe("source"), target: observe("target"),
        trackProjection: projection(),
        relations: name === "gather" ? [{
          id: "shared-distance", relation: "split", sourceEntityIds: ["common"],
          targetEntityIds: ["new-common", "old-common"]
        }] : name === "approach" ? [{
          id: "same-instant", relation: "split", sourceEntityIds: ["x"],
          targetEntityIds: ["limit-x", "point"]
        }] : []
      });
      const playback = createKpCanonicalNativeKatexSceneSession(plan);
      if (playback.session.mode !== "atom-transit")
        throw new Error(`No measured motion for ${name}.`);
      const prepared = { session: playback.session, links: plan.handoffCorrelations };
      sessions.set(name, prepared);
      return prepared;
    } catch (cause) {
      throw new RunningWatchGap("unsupported-motion", `${name} · ${cause instanceof Error ? cause.message : String(cause)}`);
    }
  }
  function retire(dispose: boolean) {
    for (const [step, playback] of sessions) {
      playback.session.retire({
        kind: "native-katex-paint-preserving-retirement",
        reason: dispose ? "surface-disposed" : "measurement-invalidated",
        structuralSuccession: "retire-preserving-paint"
      });
      // Clones freeze their computed typography. Release them with the old
      // measurements before the new playhead is painted in this same frame.
      syncKpEquationMaterialLayer({ stage: scenes.get(step)!.stage, owners: [] });
    }
    sessions.clear();
    ink = undefined;
    last = undefined;
  }
  return {
    fonts,
    invalidate() { retire(false); },
    render(frame: WatchFrame, measurement?: number) {
      const moment = measurement === undefined ? notationMoment(frame) : ["measure", measurement] as const;
      const name = moment?.[0];
      if (active !== name) {
        if (active) delete scenes.get(active)!.stage.dataset["live"];
        active = name;
        ink = undefined;
        last = undefined;
      }
      if (!moment || last === moment[1]) return ink;
      const [step, p] = moment;
      const { session, links } = prepare(step);
      const { visualOwner, frames } = session.apply(p);
      const { stage } = scenes.get(step)!;
      stage.dataset["live"] = visualOwner;
      last = p;
      // The lighting pass follows the same measured atoms as the glyphs.
      // A stationary source remains available throughout the reading interval.
      ink = { frames, links };
      return ink;
    },
    dispose() { retire(true); fonts.dispose(); }
  };
}
