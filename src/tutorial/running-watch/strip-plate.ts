import { renderKpFocusDeckAnnotation } from "../focus-deck-annotation.ts";
import { runDistance } from "../ftc-running-watch.ts";
import { fixed, seconds, watchInk } from "./plot.ts";
import { drawStrip, overview, traceBox, type TraceBox } from "./strip-graph.ts";
import { oneEdge, precision, type OneEdge } from "./one-edge.ts";
import type { WatchFrame } from "./score.ts";

export function describeStrip(edge: OneEdge, frame: WatchFrame): string {
  const { sample, h, cursor, speed } = edge;
  if (!sample) return frame.id === "total"
    ? `After ${seconds(cursor)} seconds you’ve run ${fixed(runDistance(cursor))} metres.`
    : "The total so far is the same in both distances.";
  if (sample.kind === "limit") return `Tangent slope = speed at ${edge.x} s ≈ ${speed.toFixed(3)} m/s`;
  const strip = sample.strip;
  const digits = precision(sample);
  const width = `${Number(h.toPrecision(3))} s`;
  switch (frame.id) {
    case "increment": return `${fixed(sample.nextValue)} m − ${fixed(sample.value)} m ≈ ${fixed(strip.area)} m`;
    case "zoom": return "The small graph keeps the entire area in view.";
    case "level": return `${fixed(strip.area)} metres in ${width}, all the way through the change.`;
    case "divide": case "quotient": return `${fixed(strip.area)} m ÷ ${width} ≈ ${fixed(sample.slope)} m/s`;
    case "secant": return !edge.dual ? "Keep your eye on the two ends of the strip."
      : `Rise of ${fixed(strip.area)} m over ${width} · slope ≈ ${fixed(sample.slope)} m/s`;
    default: return `${width} · ${strip.lowerHeight.toFixed(digits)} ≤ ${sample.slope.toFixed(digits)} ≤ ${strip.upperHeight.toFixed(digits)} m/s`;
  }
}

export function mountStripGraph(root: HTMLElement, plot: SVGSVGElement, ink: ReturnType<typeof watchInk>) {
  const header = root.querySelector<HTMLElement>(".rw-meter")!;
  const sample = root.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "svg");
  sample.classList.add("rw-whole");
  header.append(sample);
  const thumbnail = watchInk(sample);
  const pair = root.ownerDocument.createElement("div");
  pair.className = "rw-agreement kp-annotation-plane";
  pair.innerHTML = ["height", "slope"].map(entityId =>
    renderKpFocusDeckAnnotation({ entityId, text: entityId, role: "meta" })).join("");
  root.append(pair);
  let box: TraceBox;
  return {
    measure() {
      const { width, height } = plot.getBoundingClientRect();
      box = traceBox(width, height, header.offsetHeight);
      const surface = root.querySelector<HTMLElement>(".rw-notation")!;
      surface.style.setProperty("--width-x", `${box.left + box.width / 2}px`);
    },
    paint(frame: WatchFrame, a: Metric, b: Metric, tick: (s: string) => void) {
      const edge = oneEdge(frame);
      const zoom = edge.enlargement > 0 || frame.id === "zoom";
      header.style.visibility = edge.lift > 0 ? "hidden" : "visible";
      pair.hidden = !edge.dual;
      if (edge.dual && edge.sample) {
        const instant = edge.sample.kind === "limit";
        const value = edge.sample.slope.toFixed(precision(edge.sample));
        pair.dataset["instant"] = String(instant);
        for (const [i, label] of [...pair.children].entries()) {
          const subject = i === 0 ? instant ? "Speed" : "Height" : instant ? "Tangent slope" : "Secant slope";
          const text = `${subject}  ${value} m/s`;
          if (label.textContent !== text) label.textContent = text;
        }
      }
      header.dataset["lens"] = String(zoom);
      tick(zoom ? "" : "·");
      if (zoom) {
        thumbnail.start();
        overview(thumbnail, box, edge);
        thumbnail.finish();
        b("Whole strip", edge.sample?.kind === "finite" ? fixed(edge.sample.strip.area) : "0", "m", "entering");
      } else {
        const t = frame.id === "total" ? edge.cursor : edge.x + edge.h;
        a("Time", seconds(t), "s", "entering");
        b("Total distance", fixed(runDistance(t)), "m");
      }
      drawStrip(ink, box, frame, edge);
      return describeStrip(edge, frame);
    }
  };
}

type Metric = (title: string, value: string, units: string, role?: string) => void;
