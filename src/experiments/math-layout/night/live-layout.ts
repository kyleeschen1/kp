import { numerator, slotExpression } from "../cases.ts";
import { distributed } from "../distribution.ts";
import { draw } from "../ink.ts";
import { layout } from "../layout.ts";
import type { sampleSlot, slotPlan } from "../slot-motion.ts";
import { number, svg } from "./dom.ts";
import { geometryFor, type Destination } from "./live-geometry.ts";
import { slotView } from "./slot-view.ts";
import "./live-layout.css";

const page = `<div class="geometry">
  <div class="tools controls">
    <div class="controls" aria-label="Pin a place" role="group">
      <button data-place="source">Source a</button>
      <button data-place="first">a in ab</button>
      <button data-place="second">a in ac</button>
    </div>
    <label><input type="checkbox" id="guides" checked> Guides</label>
    <label><input type="checkbox" id="ids"> Show IDs</label>
  </div>
  <div class="pairing">
    <section class="panel"><span class="eyebrow">Live equation</span><span id="phase"></span><div id="live"></div></section>
    <section class="panel"><span class="eyebrow">Pinned endpoint</span><span id="target"></span>
      <div class="motion-ink" id="pinned" role="img"></div>
      <div id="ancestry"></div>
      <p class="note" id="relation"></p></section>
  </div>
  <dl class="coordinates">
    <div><dt>Live position</dt><dd id="now"></dd></div>
    <div><dt>Pinned position</dt><dd id="then"></dd></div>
    <div><dt>Bar width</dt><dd id="width"></dd></div>
  </dl>
  <div class="identity panel" hidden>
    <dl><div><dt>One origin</dt><dd id="origin"></dd></div>
      <div><dt>Pinned occurrence</dt><dd id="occurrence"></dd></div>
      <div><dt>Live instance</dt><dd id="instance"></dd></div>
      <div><dt>Typeface</dt><dd id="face"></dd></div></dl>
  </div>
  <p class="note">Coordinates are in em from the left edge and the dotted baseline. Positive y points down.
    The dashed box spans the bar. At Release the denominator alone sets its width.</p>
</div>`;

type Rect = { x: number; y: number; width: number; height: number };
type PerFrame = ReturnType<ReturnType<typeof geometryFor>>;
function guides(el: SVGSVGElement) {
  const g = svg(el, "g", { class: "guides", "pointer-events": "none", "aria-hidden": "true",
    fill: "none", stroke: "var(--teal)", "stroke-width": 24 });
  svg(g, "line", { x1: 0, x2: "100%", y1: 0, y2: 0, "stroke-dasharray": "50 75" });
  const span = svg(g, "rect", { "stroke-dasharray": "120 85" });
  const marker = svg(g, "rect", { stroke: "var(--accent)", "stroke-width": 32, rx: 40 });
  const origin = svg(g, "circle", { fill: "var(--accent)", stroke: "none", r: 57 });
  function position(rect: SVGRectElement, box: Rect, padding: number) {
    rect.setAttribute("x", String(1000 * box.x - padding));
    rect.setAttribute("y", String(1000 * box.y - padding));
    rect.setAttribute("width", String(1000 * box.width + padding * 2));
    rect.setAttribute("height", String(1000 * box.height + padding * 2));
  }
  return (f: PerFrame, pinned: boolean) => {
    const point = pinned ? f.target : f.pose;
    const present = pinned || f.visible;
    marker.style.display = origin.style.display = present ? "" : "none";
    span.style.display = pinned ? "none" : "";
    if (!pinned) position(span, f.slot, 65);
    origin.setAttribute("cx", String(1000 * point.x));
    origin.setAttribute("cy", String(1000 * point.y));
    position(marker, pinned ? f.endpoint : f.live, 75);
  };
}

type Plan = ReturnType<typeof slotPlan>;
type Poses = ReturnType<typeof sampleSlot>;
const coords = (p: { x: number; y: number }) => "(" + number(p.x,3) + ", " + number(p.y,3) + ")";

export function mount(root: HTMLElement) {
  root.innerHTML = page;
  const at = (s: string) => root.querySelector<HTMLElement>(s)!;
  const choices = [...root.querySelectorAll<HTMLButtonElement>("[data-place]")];
  const guide = root.querySelector<HTMLInputElement>("#guides")!;
  const ids = root.querySelector<HTMLInputElement>("#ids")!;
  let selection: Destination = "second";
  let current: { progress: number; poses: Poses; plan: Plan } | undefined;
  let sample: ReturnType<typeof geometryFor> | undefined;
  let mark: ReturnType<typeof guides> | undefined;

  function project() {
    if (!current || !sample) return;
    const f = sample(selection, current.progress, current.poses);
    mark?.(f, false);
    at("#phase").textContent = f.location;
    at("#now").textContent = f.visible ? coords(f.pose) : "Not yet visible";
    at("#width").textContent = number(f.bar.width,3) + " em";
    at("#instance").textContent = f.visible ? f.instance : "No visible copy";
  }

  const motion = slotView(at("#live"), (progress, poses, plan) => {
    current = { progress, poses, plan };
    sample ??= geometryFor(plan);
    project();
  });
  mark = guides(root.querySelector<SVGSVGElement>("#live svg")!);

  function pin(place: Destination) {
    if (!sample || !current) return;
    selection = place;
    const f = sample(selection, current.progress, current.poses);
    const original = place === "source";
    const product = place === "first" ? "ab" : "ac";
    const end = layout(slotExpression(original ? numerator : distributed));
    const ink = draw({ ...current.plan.box, marks: end.marks });
    const node = ink.querySelector<SVGElement>(`[data-instance="${f.target.id}"]`)!;
    node.setAttribute("fill", "var(--accent)");
    guides(ink)(f, true);
    const label = original ? "Before distribution" : "After distribution";
    at("#target").textContent = label;
    at("#pinned").setAttribute("aria-label", label + (original ? ", original factor" : ", factor in " + product));
    at("#pinned").replaceChildren(ink);
    at("#ancestry").textContent = "Fraction → numerator → " + (original ? "factor a" : product + " → factor a");
    at("#relation").textContent = original ? "The original drawing continues into the first product. This snapshot stays at its starting point." :
      place === "first" ? "The original mark carries this occurrence. The new copy travels to the other product." :
      "The second drawing appears only as the factor branches. Both copies refer to the original a.";
    for (const b of choices) b.setAttribute("aria-pressed", String(place === b.dataset["place"]));
    at("#then").textContent = coords(f.target);
    at("#origin").textContent = f.source;
    at("#occurrence").textContent = f.occurrence;
    at("#face").textContent = f.face;
    project();
  }
  for (const b of choices) b.onclick = () => {
    const place = b.dataset["place"];
    if (place === "first" || place === "second" || place === "source") pin(place);
  };
  guide.onchange = () => root.classList.toggle("without-guides", !guide.checked);
  ids.onchange = () => { at(".identity").hidden = !ids.checked; };
  pin(selection);
  return { pause: motion.pause, dispose() {
    guide.onchange = ids.onchange = null;
    for (const b of choices) b.onclick = null;
    motion.dispose();
  } };
}
