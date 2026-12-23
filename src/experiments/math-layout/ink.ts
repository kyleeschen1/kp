import { createKpReaderTimelinePlaybackClock } from "../../reader/runtime/timeline-playback-clock.ts";
import { numerator, slotExpression } from "./cases.ts";
import { layout, LayoutGap, thickness, type Box, type Mark } from "./layout.ts";

const unit = 1000;
const ns = "http://www.w3.org/2000/svg";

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
      node.setAttribute("font-family", "KaTeX_" + m.face.split("-")[0]);
      if (m.face === "Math-Italic") node.setAttribute("font-style", "italic");
      node.textContent = m.char;
    }
    node.dataset["instance"] = m.id;
    pose(m, node, m.x, m.y);
    svg.append(node);
  }
  return svg;
}

// Project one existing layout twice. Only the numerator is detached.
// The denominator and neighbors retain their occurrence paths in both.
export function slotPlan(display: boolean) {
  const style = display ? "display" : "text";
  const full = layout(slotExpression(numerator), style);
  const released = layout(slotExpression(""), style);
  const targets = new Map(released.marks.map(m => [m.id, m]));
  const top = full.marks.filter(m => m.id.includes(".top."));
  const bar = full.marks.find(m => m.kind === "rule");
  if (!top.length || !bar) throw new LayoutGap("slot", "Expected a numerator above a fraction rule.");
  // Clear the entire reserved region, including the gap above the rule.
  const lift = full.rise + bar.y + .25;
  const tracks = full.marks.map(m => {
    const target = targets.get(m.id);
    if (!target) {
      if (!m.id.includes(".top.")) throw new LayoutGap(m.id, "Missing retained mark.");
      return { m, dx: 0, dy: -lift, scale: 1, lifted: true };
    }
    if (target.kind !== m.kind || (m.kind === "glyph" && target.kind === "glyph" && m.char !== target.char))
      throw new LayoutGap(m.id, "Inconsistent retained mark.");
    return { m, dx: target.x - m.x, dy: target.y - m.y,
      scale: target.kind === "rule" && m.kind === "rule" ? target.width / m.width : 1, lifted: false };
  });
  return { box: { ...full, rise: full.rise + lift }, tracks };
}

export function mountSlot(panel: HTMLDetailsElement, display: boolean, initial: number) {
  const { box, tracks } = slotPlan(display);
  const svg = draw(box);
  panel.querySelector(".motion-ink")!.replaceChildren(svg);
  const nodes = [...svg.querySelectorAll<SVGElement>("[data-instance]")];
  const clock = createKpReaderTimelinePlaybackClock({ id: "layout-slot", durationMs: 3400 });
  const range = panel.querySelector("input")!;
  const play = panel.querySelector("button")!;
  const stops = panel.querySelectorAll<HTMLButtonElement>("button[data-stop]");
  const pause = () => { clock.pause(); play.textContent = "Play"; };
  let lastLift = 0, lastRelease = 0;
  function render() {
    const p = clock.getSnapshot().progress;
    const lift = Math.min(1, 2 * p), release = Math.max(0, 2 * p - 1);
    tracks.forEach(({ m, dx, dy, scale, lifted }, i) => {
      const t = lifted ? lift : release;
      if (t === (lifted ? lastLift : lastRelease) || (dx === 0 && dy === 0 && scale === 1)) return;
      pose(m, nodes[i]!, m.x + t * dx, m.y + t * dy, 1 + t * (scale - 1));
    });
    lastLift = lift;
    lastRelease = release;
    range.valueAsNumber = Math.round(p * 1000);
    range.setAttribute("aria-valuetext", p === 0 ? "Original" : p === .5 ? "Space held" :
      p === 1 ? "Space released" : p < .5 ? "Lifting numerator" : "Closing space");
    stops.forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset["stop"]) === p)));
    const label = clock.getStatus() === "playing" ? "Pause" : "Play";
    if (play.textContent !== label) play.textContent = label;
  }
  clock.subscribe(render);
  clock.seek(initial);
  play.onclick = () => {
    if (clock.getStatus() === "playing") return pause();
    if (clock.getSnapshot().progress === 1) clock.seek(0);
    clock.play({ direction: "forward", stopAt: 1 });
    render();
  };
  range.oninput = () => clock.seek(range.valueAsNumber / 1000);
  stops.forEach(button => { button.onclick = () => clock.seek(Number(button.dataset["stop"])); });
  panel.ontoggle = () => { if (!panel.open) pause(); };
  return {
    pause,
    dispose() {
      panel.ontoggle = null;
      play.onclick = range.oninput = null;
      stops.forEach(button => { button.onclick = null; });
      clock.dispose();
    }
  };
}
