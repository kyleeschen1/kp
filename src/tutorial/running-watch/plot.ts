import { createGraph2DObject, type NumericDomain } from "../../semantic/graph.ts";
import { projectGraphPoint } from "../../rendering/graph-2d-scene.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";

export function plot(id: string, width: number, height: number, xDomain: NumericDomain, yDomain: NumericDomain,
  left = 0, top = 0) {
  const graph = createGraph2DObject({
    id, label: id, xAxisId: `${id}.x`, yAxisId: `${id}.y`, xDomain, yDomain, width, height
  });
  const x = (v: number) => left + projectGraphPoint(graph, { x: v, y: 0 }).x;
  const y = (v: number) => top + projectGraphPoint(graph, { x: 0, y: v }).y;
  const at = (t: number, v: number) => `${x(t)} ${y(v)}`;
  // The runner's speed is a quadratic. A single exact Bézier avoids mesh
  // artifacts and keeps even the thinnest strip attached to the same curve.
  const quadratic = (start: number, end: number, value: (t: number) => number) => {
    const mid = (start + end) / 2;
    const a = value(start), b = value(end), control = 2 * value(mid) - (a + b) / 2;
    return `M${at(start, a)} Q${at(mid, control)} ${at(end, b)}`;
  };
  const area = (start: number, end: number, value: (t: number) => number, base = 0) =>
    `${quadratic(start, end, value)} L${at(end, base)} L${at(start, base)} Z`;
  return { graph, x, y, at, quadratic, area };
}
export type Plot = ReturnType<typeof plot>;

export const fixed = (v: number) => v.toFixed(2);
export const seconds = (v: number) => String(Number(v.toFixed(2)));

// Rounding must not move the turning point or announce a tie on a
// neighboring frame. Keep the ordinary two digits away from close calls.
export function pairDigits(x: number, y: number) {
  let digits = 2;
  if (x === y) return digits;
  while (digits < 5 && (x.toFixed(digits) === y.toFixed(digits)
    || Math.abs(x - y).toFixed(digits) === (0).toFixed(digits))) digits += 1;
  return digits;
}

export function amount(v: number) {
  const magnitude = Math.abs(v);
  const value = magnitude > 0 && magnitude < .005 ? magnitude.toPrecision(2) : fixed(magnitude);
  return (v < 0 ? "−" : v > 0 ? "+" : "") + value;
}

/** Stable SVG marks survive every seek. The projection supplies geometry,
 * never screen-derived values to the model. Axes use actual CSS pixels. */
export function watchInk(svg: SVGSVGElement) {
  const marks = new Map<string, SVGElement>();
  // Direct jumps and reverse scrubbing must agree about which marks are on top.
  const layers = ["fills", "grid", "lines", "dots", "labels"].map(id => {
    const group = svg.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "g");
    group.dataset["layer"] = id;
    svg.append(group);
    return group;
  });
  let shown = new Set<string>();
  const mark = (tag: "path" | "text" | "circle", id: string, role: string, attrs: Record<string, number | string>) => {
    let node = marks.get(id);
    if (!node) {
      node = svg.ownerDocument.createElementNS("http://www.w3.org/2000/svg", tag);
      node.dataset["mark"] = id;
      marks.set(id, node);
      const order = tag === "text" ? 4 : tag === "circle" ? 3
        : role.includes("fill") ? 0 : role.includes("grid") ? 1 : 2;
      layers[order]!.append(node);
    }
    if (shown.has(id) || node.localName !== tag) throw new RunningWatchGap("invalid-score", `Repeated ink ${id}.`);
    shown.add(id);
    if (node.style.display) node.style.display = "";
    if (node.getAttribute("class") !== role) node.setAttribute("class", role);
    for (const [key, value] of Object.entries(attrs)) {
      const next = String(value);
      if (node.getAttribute(key) !== next) node.setAttribute(key, next);
    }
    return node;
  };
  return {
    start() { shown = new Set<string>(); },
    finish() {
      for (const [id, node] of marks) if (!shown.has(id) && !node.style.display) node.style.display = "none";
    },
    path: (id: string, role: string, d: string, opacity = 1) =>
      mark("path", id, role, { d, opacity }),
    line: (id: string, role: string, x: number, y: number, u: number, v: number, opacity = 1) =>
      mark("path", id, role, { d: `M${x} ${y} L${u} ${v}`, opacity }),
    dot: (id: string, role: string, cx: number, cy: number, r = 4) =>
      mark("circle", id, role, { cx, cy, r }),
    tick(id: string, x: number, y: number, value: string, role = "", anchor = "middle") {
      const node = mark("text", id, role, { x, y, "text-anchor": anchor });
      if (node.textContent !== value) node.textContent = value;
      return node;
    }
  };
}
export type Ink = ReturnType<typeof watchInk>;
