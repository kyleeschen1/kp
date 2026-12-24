import { createKpReaderTimelinePlaybackClock } from "../../reader/runtime/timeline-playback-clock.ts";
import { sampleSlot, slotPlan, stops } from "./slot-motion.ts";
import { thickness, type Box, type Mark } from "./layout.ts";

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

export function mountSlot(panel: HTMLDetailsElement, display: boolean, initial: number,
  onSample?: (progress: number, poses: ReturnType<typeof sampleSlot>, plan: ReturnType<typeof slotPlan>) => void,
  step?: Parameters<typeof slotPlan>[1]) {
  const plan = slotPlan(display, step);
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
  const clock = createKpReaderTimelinePlaybackClock({ id: "layout-slot", durationMs: 6800,
    initialProgress: initial });
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const range = panel.querySelector("input")!;
  const play = panel.querySelector<HTMLButtonElement>(".play")!;
  const reverse = panel.querySelector<HTMLButtonElement>(".reverse")!;
  const status = panel.querySelector<HTMLElement>(".reading")!;
  const last = stops.length - 1;
  const checkpoints = stops.map((name, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.onclick = () => clock.seek(i / last);
    return button;
  });
  panel.querySelector(".stops")!.replaceChildren(...checkpoints);
  let direction: "forward" | "rewind" = "forward";
  let previous: ReturnType<typeof sampleSlot> | undefined;
  let previousReading: string | undefined;
  const position = () => Math.round(clock.getSnapshot().progress * 1000) / 1000;
  function controls() {
    const running = clock.getStatus() === "playing";
    play.textContent = reduced.matches ? "Next" : running && direction === "forward" ? "Pause" : "Play";
    reverse.textContent = reduced.matches ? "Back" : running && direction === "rewind" ? "Pause" : "Reverse";
    play.disabled = reduced.matches && position() === 1;
  }
  function render() {
    const p = position();
    const poses = sampleSlot(plan, p);
    poses.forEach(({ x, y, stretch, opacity }, i) => {
      const prior = previous?.[i], node = nodes[i]!;
      if (!prior || prior.x !== x || prior.y !== y || prior.stretch !== stretch)
        pose(plan.tracks[i]!.m, node, x, y, stretch);
      if (prior?.opacity !== opacity) node.setAttribute("opacity", String(opacity));
    });
    previous = poses;
    const beat = p * last;
    if (reverse.disabled !== (p === 0)) reverse.disabled = p === 0;
    range.valueAsNumber = p * 1000;
    const label = reading(beat);
    if (previousReading !== label) {
      previousReading = label;
      status.textContent = label;
      range.setAttribute("aria-valuetext", label);
      checkpoints.forEach((button, i) => button.setAttribute("aria-pressed", String(i === beat)));
    }
    if (clock.getStatus() !== "playing") controls();
    onSample?.(p, poses, plan);
  }
  function pause() {
    clock.pause();
    controls();
  }
  function move(next: typeof direction) {
    if (reduced.matches) {
      const step = next === "forward" ? 1 : -1;
      clock.seek((Math.round(position() * last) + step) / last);
      return;
    }
    if (clock.getStatus() === "playing" && next === direction) return pause();
    if (next === "forward" && position() === 1) clock.seek(0);
    direction = next;
    clock.play({ direction, stopAt: direction === "forward" ? 1 : 0 });
    controls();
  }
  function motionPreference() {
    range.step = reduced.matches ? String(1000 / last) : "1";
    clock.seek(reduced.matches ? Math.round(position() * last) / last : position());
  }
  clock.subscribe(render);
  motionPreference();
  panel.querySelector(".motion-ink")!.replaceChildren(svg);
  reduced.addEventListener("change", motionPreference);
  play.onclick = () => move("forward");
  reverse.onclick = () => move("rewind");
  range.oninput = () => clock.seek(range.valueAsNumber / 1000);
  panel.ontoggle = () => { if (!panel.open) pause(); };
  return {
    pause, position, seek: (p: number) => clock.seek(p),
    dispose() {
      panel.ontoggle = null;
      reduced.removeEventListener("change", motionPreference);
      play.onclick = reverse.onclick = range.oninput = null;
      checkpoints.forEach(button => { button.onclick = null; });
      clock.dispose();
    }
  };
}
