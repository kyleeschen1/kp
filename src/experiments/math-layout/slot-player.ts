import { mountTransport } from "./transport.ts";
import type { slotPlan } from "./slot-motion.ts";
import { sampleSlot, stops } from "./slot-sample.ts";
import type { Box, Mark } from "./layout.ts";
import { thickness } from "./layout-values.ts";

const unit = 1000;
const ns = "http://www.w3.org/2000/svg";
export const monoFamily = "Kinetic Press New Computer Modern Mono";
export function glyphFamily(face: Extract<Mark, {kind: "glyph"}>["face"]) {
  return face === "KP-Mono" ? monoFamily : "KaTeX_" + face.split("-")[0];
}

function pose(m: Mark, node: SVGElement, x: number, y: number, stretch = 1) {
  node.setAttribute("transform", "translate(" + x * unit + " " + y * unit + ") scale(" +
    m.size * stretch + " " + m.size + ")");
}

export function draw(box: Box) {
  const svg = document.createElementNS(ns, "svg");
  const height = box.rise + box.depth;
  svg.setAttribute("viewBox", [0, -box.rise * unit, box.width * unit, height * unit].join(" "));
  svg.setAttribute("aria-hidden", "true");
  svg.style.width = box.width + "em";
  svg.style.height = height + "em";
  svg.style.verticalAlign = -box.depth + "em";
  svg.setAttribute("fill", "currentColor");
  for (const m of box.marks) {
    const node = document.createElementNS(ns, m.kind === "rule" ? "rect" : "text");
    if (m.kind === "rule") {
      node.setAttribute("width", String(unit * m.width));
      node.setAttribute("height", String(unit * thickness));
      node.setAttribute("y", String(-unit * thickness / 2));
    } else {
      node.setAttribute("font-size", String(unit));
      node.setAttribute("font-family", glyphFamily(m.face));
      if (m.face === "Math-Italic") node.setAttribute("font-style", "italic");
      node.textContent = m.char;
    }
    node.dataset["instance"] = m.id;
    pose(m, node, m.x, m.y);
    svg.append(node);
  }
  return svg;
}

function reading(beat: number) {
  if (beat === 0) return "The numerator sets the width of the bar.";
  if (beat < 1) return "Watch the space above the bar.";
  if (beat === 1) return "The bar keeps its original width.";
  if (beat < 2) return "The bar and the denominator move together.";
  if (beat === 2) return "Only the denominator sets the width.";
  if (beat < 3) return beat < 2.5 ? "Watch the width of the bar." : "The numerator moves as a group.";
  if (beat === 3) return "One factor multiplies the whole sum.";
  if (beat < 4) return "Follow the same factor to both terms.";
  return "Both products share the same factor.";
}

// A single sample can drive several independent views, each with its own
// retained marks. Only the host owns the clock.
export function slotInk(plan: ReturnType<typeof slotPlan>) {
  const svg = draw(plan.box);
  const elements = new Map([...svg.querySelectorAll<SVGElement>("[data-instance]")]
    .map(node => [node.dataset["instance"], node]));
  const nodes = plan.tracks.map(({ m, role, end }) => {
    const node = elements.get(m.id)!;
    node.dataset["role"] = role;
    node.dataset["from"] = m.occurrence ?? m.id;
    if (end) node.dataset["to"] = end.occurrence ?? end.id;
    return node;
  });
  let previous: ReturnType<typeof sampleSlot> | undefined;
  return {svg,paint(poses: ReturnType<typeof sampleSlot>) {
    poses.forEach(({ x, y, stretch, opacity }, i) => {
      const prior = previous?.[i], node = nodes[i]!;
      if (!prior || prior.x !== x || prior.y !== y || prior.stretch !== stretch)
        pose(plan.tracks[i]!.m, node, x, y, stretch);
      if (prior?.opacity !== opacity) node.setAttribute("opacity", String(opacity));
    });
    previous = poses;
  }};
}

export function playSlot(panel: HTMLDetailsElement, plan: ReturnType<typeof slotPlan>, initial: number,
  onSample?: (progress: number, poses: ReturnType<typeof sampleSlot>, plan: ReturnType<typeof slotPlan>) => void) {
  const ink = slotInk(plan);
  const transport = mountTransport(panel, { id: "layout-slot", durationMs: 6800, initial, stops, reading,
    paint(p) {
      const poses = sampleSlot(plan, p);
      ink.paint(poses);
      onSample?.(p, poses, plan);
    }
  });
  panel.querySelector(".motion-ink")!.replaceChildren(ink.svg);
  return transport;
}
