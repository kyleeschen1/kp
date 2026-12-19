import { focusRefs, targetIds, type WatchTarget } from "./attention.ts";
import { availableTargets } from "./evidence.ts";
import type { WatchFrame } from "./score.ts";

/** Additional visible occurrences of the marks related by the score. The
 * same left edge is both a time bound and evidence for a subtraction. */
const extra: Record<WatchTarget, readonly string[]> = {
  speed: ["now-trace", "now-preview", "first"],
  average: ["mean-trace", "mean-preview", "second"],
  incoming: ["annotation-in", "link-in", "right-edge"],
  outgoing: ["annotation-out", "link-out", "left-edge", "subtract"],
  remove: ["leaving", "left-edge-dot", "left-edge-value", "then-function"],
  earlier: ["duration"],
  window: ["overlap", "steady", "steady-total", "history", "window"],
  common: ["new-common", "old-common", "take-common", "join", "common"],
  upper: ["right-edge-dot", "right-edge-value", "right-time", "at-x", "x", "limit-x", "point", "top", "cursor", "counted", "now-function"],
  lower: ["left-edge-dot", "left-edge-value", "left-time"],
  strip: ["detail-strip", "whole-strip", "extra", "detail-from", "detail-to"],
  width: ["extra", "rise-run"],
  height: ["detail-profile", "slope", "average", "bounds"],
  limit: ["low", "high", "rise-run", "second-total", "first-total", "prime", "point"]
};
const marks = new Map(targetIds.map(id => [id, new Set([...focusRefs(id), ...extra[id]])]));
const labels: Record<WatchTarget, string> = {
  remove: "Why subtract?", earlier: "Which time?", upper: "Right edge", lower: "Left edge",
  common: "Shared area", outgoing: "What leaves?", incoming: "What enters?",
  width: "Why h?", height: "Why divide?", limit: "Which slope?", strip: "Added distance",
  speed: "Current speed", average: "The average", window: "Distance"
};
export const targetLabel = (id: WatchTarget) => labels[id];

export function shortcuts(frame: WatchFrame) {
  const options = availableTargets(frame);
  if (options.includes("earlier") && options.includes("remove")) return ["remove", "earlier"] as const;
  if (options.includes("height")) return frame.id === "level" || frame.id === "divide" || frame.id === "quotient"
    ? ["height", "width"] as const : ["limit", "height"] as const;
  return options.slice(0, 2);
}

function roleOf(node: HTMLElement | SVGElement): string {
  return node.dataset["mark"] ?? node.dataset["kpEquationMaterialSemanticEntityId"] ??
    node.dataset["kpSemanticEntityId"] ?? node.dataset["metric"] ?? node.dataset["kpFocusDeckAnnotation"] ?? "";
}

const painted = [
  "[data-mark]", "[data-metric]", ".rw-agreement [data-kp-focus-deck-annotation]",
  '.rw-scene[data-live="source-native"] [data-endpoint="source"] [data-kp-semantic-entity-id]',
  '.rw-scene[data-live="target-native"] [data-endpoint="target"] [data-kp-semantic-entity-id]',
  '.rw-scene[data-live="material-scene"] [data-kp-equation-material-semantic-entity-id]'
].join(",");

function visible(stage: HTMLElement) {
  return [...stage.querySelectorAll<HTMLElement | SVGElement>(painted)]
    .filter(node => node.style.display !== "none" && node.style.opacity !== "0" && node.getClientRects().length > 0);
}

export function selectMarks(stage: HTMLElement, target?: WatchTarget) {
  for (const node of stage.querySelectorAll("[data-selected]")) node.removeAttribute("data-selected");
  if (target) for (const node of visible(stage)) {
    if (marks.get(target)!.has(roleOf(node))) node.setAttribute("data-selected", target);
  }
}

/** Native elements can be very small, and in-flight paint is intentionally
 * inert. Hit test only on a deliberate tap, in the realized frame. */
export function pickTargets(stage: HTMLElement, event: MouseEvent, frame: WatchFrame) {
  const options = availableTargets(frame);
  const roles = new Set<string>();
  let nearest = Infinity;
  for (const node of visible(stage)) {
    const role = roleOf(node);
    if (!options.some(id => marks.get(id)!.has(role))) continue;
    const box = node.getBoundingClientRect();
    if (box.width + box.height === 0) continue;
    const dx = Math.max(0, event.clientX - box.right, box.left - event.clientX);
    const dy = Math.max(0, event.clientY - box.bottom, box.top - event.clientY);
    if (node instanceof SVGPathElement && box.width > 24 && box.height > 24 && node !== event.target) continue;
    if (getComputedStyle(node).visibility === "hidden" || Number(getComputedStyle(node).opacity) < .08) continue;
    const distance = Math.hypot(dx, dy);
    if (distance > 9 || distance > nearest + .5) continue;
    if (distance < nearest - .5) roles.clear();
    nearest = Math.min(distance, nearest);
    roles.add(role);
  }
  if (roles.has("subtract") && options.includes("remove")) return ["remove"] as const;
  if (roles.has("offset") && options.includes("earlier")) return ["earlier"] as const;
  return options.filter(id => [...roles].some(role => marks.get(id)!.has(role)));
}
