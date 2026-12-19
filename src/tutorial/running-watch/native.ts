import { createKpEquationFontReadiness } from "../../rendering/equation-font-readiness.ts";
import { observeKpNativeKatexRenderedScene } from "../../rendering/native-katex-rendered-scene.ts";
import {
  compileKpCanonicalNativeKatexScenePlan, createKpCanonicalNativeKatexSceneSession
} from "../../rendering/native-katex-scene-compositor.ts";
import { divideMotion, limitMotion } from "./quotient-motion.ts";
import { returnToOverlap } from "./cancellation.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { notationMoment, putFormula, transitions, type NotationStep } from "./notation.ts";
import type { WatchFrame } from "./score.ts";

type Session = ReturnType<typeof createKpCanonicalNativeKatexSceneSession>;

/** This host supplies the annotated native poses, including the graph labels.
 * The reader's measured compositor owns every atom, path and endpoint handoff. */
export function mountWatchNotation(surface: HTMLElement, steps: readonly NotationStep[]) {
  const doc = surface.ownerDocument;
  const scenes = new Map(steps.map(name => {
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
      const plan = compileKpCanonicalNativeKatexScenePlan({
        source: observe("source"), target: observe("target"),
        trackProjection: name === "cancel"
          ? returnToOverlap(surface.querySelector<HTMLElement>('[data-origin="common"]')!)
          : name === "divide" ? divideMotion : name === "approach" ? limitMotion : undefined,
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
      sessions.set(name, playback);
      return playback;
    } catch (cause) {
      throw new RunningWatchGap("unsupported-motion", `${name} · ${cause instanceof Error ? cause.message : String(cause)}`);
    }
  }
  function retire(dispose: boolean) {
    for (const playback of sessions.values()) playback.session.retire({
      kind: "native-katex-paint-preserving-retirement",
      reason: dispose ? "surface-disposed" : "measurement-invalidated",
      structuralSuccession: "retire-preserving-paint"
    });
    sessions.clear();
    last = undefined;
  }
  return {
    fonts,
    invalidate() { retire(false); },
    render(frame: WatchFrame) {
      const moment = notationMoment(frame);
      const name = moment?.[0];
      if (active !== name) {
        if (active) delete scenes.get(active)!.stage.dataset["live"];
        active = name;
        last = undefined;
      }
      if (!moment || last === moment[1]) return;
      const [step, p] = moment;
      const { stage, roots } = scenes.get(step)!;
      const owner = prepare(step).session.apply(p).visualOwner;
      stage.dataset["live"] = owner;
      for (const [i, root] of roots.entries()) {
        root.style.pointerEvents = owner === (i ? "target-native" : "source-native") ? "auto" : "none";
      }
      last = p;
    },
    dispose() { retire(true); fonts.dispose(); }
  };
}
