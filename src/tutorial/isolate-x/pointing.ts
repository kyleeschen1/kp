import { AlgebraGap, logarithmParts, type Cue, type LessonCue } from "./score.ts";

export const meanings = {
  base: {
    symbol: "2", title: "The base",
    hint: "The number we raise to a power.",
    detail: "We raise 2 to a power to get 16.",
    copy: "To get 16, we raise 2 to a power. The little 2 tells us how to read the logarithm. It asks, “What power of 2 gives 16?”"
  },
  unknown: {
    symbol: "x", title: "The missing exponent",
    hint: "The power we’re looking for.",
    detail: "Which power of 2 gives 16?",
    copy: "The x sits above the 2 because it stands for the power we need. The logarithm asks for that power, so we can write x on its own."
  }
} as const;
export type Point = keyof typeof meanings;
export function isPoint(id: unknown): id is Point {
  return id === "base" || id === "unknown";
}

const scopeReadings = [
  { id: "base", label: "Base 2", ...meanings.base },
  { id: "operator", label: "Logarithm to base 2", title: "The operator",
    detail: "Which power of 2 gives the input?" },
  { id: "expression", label: "Logarithm of 16 to base 2", title: "The expression",
    detail: "The input is 16. The power is 4." }
] as const;

export const logScopes = scopeReadings.map(reading => {
  const parts = logarithmParts[reading.id];
  return {
    ...reading,
    tex: parts.map(part => typeof part === "string" ? part : part[1]).join(""),
    members: parts.flatMap(part => typeof part === "string" ? [] : [part[0]])
  };
});

// The linear coefficient is also called "base" in the score. Bind the
// interpretation to this inverse reading and its two neighboring holds.
export function logReading(score: readonly LessonCue[]) {
  const index = score.findIndex(c => c.id === "log");
  const step = score[index];
  const before = score[index - 1], after = score[index + 1];
  if (step?.action !== "read-log" || step.line !== "log" || before?.line !== "sixteen" || after?.line !== "answer")
    throw new AlgebraGap("invalid-score", "Pointing needs the power and its logarithm in the same reading.");
  return {
    index, before, step,
    position(cue: Cue, p: number) {
      if (cue === step) return p;
      if (cue === before && p === 1) return 0;
      if (cue === after && p === 0) return 1;
      return undefined;
    }
  };
}

// Match the paint owner, never the hidden native endpoints behind it.
// Noninteractive ink participates too, so tapping 16 cannot pick a nearby 2.
const owners = [
  '[data-live="source-native"] [data-endpoint="source"] [data-kp-semantic-entity-id]',
  '[data-live="target-native"] [data-endpoint="target"] [data-kp-semantic-entity-id]',
  '[data-live="material-scene"] [data-kp-equation-material-semantic-entity-id]'
].join(",");

// Measure only on intent. Stay below the whole line even if x is
// travelling above the base. Scrolling dismisses the note instead of tracking it.
export function symbolAnchor(stage: HTMLElement, point: Point) {
  let mark: DOMRect | undefined, bottom = -Infinity;
  for (const node of stage.querySelectorAll<HTMLElement>(owners)) {
    const box = node.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    bottom = Math.max(bottom, box.bottom);
    const id = node.dataset["kpEquationMaterialSemanticEntityId"] ?? node.dataset["kpSemanticEntityId"];
    if (id === point) mark = box;
  }
  return mark && { mark, bottom, adjacent: bottom - mark.bottom < 20 };
}

export function pickSymbol(stage: HTMLElement, x: number, y: number) {
  let closest = Infinity;
  let candidate: string | undefined;
  for (const node of stage.querySelectorAll<HTMLElement>(owners)) {
    const box = node.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const distance = Math.hypot(Math.max(0, x - box.right, box.left - x), Math.max(0, y - box.bottom, box.top - y));
    if (distance > 10 || distance > closest + .5) continue;
    const style = getComputedStyle(node);
    if (style.visibility === "hidden" || Number(style.opacity) < .08) continue;
    const id = node.dataset["kpEquationMaterialSemanticEntityId"] ?? node.dataset["kpSemanticEntityId"];
    if (distance < closest - .5) candidate = id;
    else if (candidate !== id) candidate = undefined;
    closest = Math.min(closest, distance);
  }
  return isPoint(candidate) ? candidate : undefined;
}
