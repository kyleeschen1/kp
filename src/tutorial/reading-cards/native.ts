import { syncKpEquationMaterialLayer } from "../../rendering/equation-material-layer-dom.ts";
import { createKpEquationFontReadiness } from "../../rendering/equation-font-readiness.ts";
import { observeKpNativeKatexRenderedScene } from "../../rendering/native-katex-rendered-scene.ts";
import {
  compileKpCanonicalNativeKatexScenePlan, createKpCanonicalNativeKatexSceneSession,
  type KpNativeKatexSceneTrackFrame
} from "../../rendering/native-katex-scene-compositor.ts";
import type { KpCanonicalNativeKatexSceneInput } from "../../rendering/native-katex-scene-compositor.ts";

type Session = {
  session: ReturnType<typeof createKpCanonicalNativeKatexSceneSession>["session"];
  links: ReturnType<typeof compileKpCanonicalNativeKatexScenePlan>["handoffCorrelations"];
};
export type CardInkFrame = Pick<Session, "links"> & { frames: readonly KpNativeKatexSceneTrackFrame[] };


type Motion = {
  trackProjection: NonNullable<KpCanonicalNativeKatexSceneInput["trackProjection"]>;
  relations: KpCanonicalNativeKatexSceneInput["relations"];
};

// Each lesson supplies the semantic pair and its authored motion. Geometry
// belongs to this mounted stage and is discarded on a layout change.
export function mountCardNotation<Step extends string>(surface: HTMLElement, options: {
  namespace: string;
  steps: ReadonlySet<Step>;
  pose: (root: HTMLElement, step: Step, endpoint: 0 | 1) => void;
  motion: (step: Step, stage: (other: Step) => HTMLElement | undefined) => Motion;
  Gap: new (code: "missing-target" | "unsupported-motion", message: string) => Error;
}) {
  const doc = surface.ownerDocument;
  const { steps: poses, namespace, Gap } = options;
  const scenes = new Map([...poses].map(name => {
    const stage = doc.createElement("div");
    stage.className = "rw-scene";
    stage.dataset["step"] = name;
    const roots = ([0, 1] as const).map(i => {
      const root = doc.createElement("div");
      root.className = "rw-pose";
      root.dataset["endpoint"] = i === 0 ? "source" : "target";
      options.pose(root, name, i);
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
  const sessions = new Map<Step, Session>();
  let active: Step | undefined;
  let last: number | undefined;
  let ink: CardInkFrame | undefined;
  function prepare(name: Step) {
    const previous = sessions.get(name);
    if (previous) return previous;
    const scene = scenes.get(name);
    if (!scene) throw new Gap("missing-target", `Missing card transition ${name}.`);
    try {
      const observe = (endpoint: "source" | "target") => observeKpNativeKatexRenderedScene({
        stage: scene.stage, endpoint, root: scene.roots[endpoint === "source" ? 0 : 1]!,
        fontReadiness: fonts, includeHiddenPaint: true,
        semanticEntityId: `${namespace}.${name}`, presentationGroupId: `group.${namespace}.${name}`
      });
      const plan = compileKpCanonicalNativeKatexScenePlan({
        source: observe("source"), target: observe("target"),
        ...options.motion(name, other => scenes.get(other)?.stage)
      });
      const playback = createKpCanonicalNativeKatexSceneSession(plan);
      if (playback.session.mode !== "atom-transit")
        throw new Error(`No measured motion for ${name}.`);
      const prepared = { session: playback.session, links: plan.handoffCorrelations };
      sessions.set(name, prepared);
      return prepared;
    } catch (cause) {
      throw new Gap("unsupported-motion", `${name} · ${cause instanceof Error ? cause.message : String(cause)}`);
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
    render(moment: readonly [Step, number] | undefined) {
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
