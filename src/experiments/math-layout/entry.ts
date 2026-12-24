import "katex/dist/katex.css";
import "./sheet.css";
import { enclosureCases } from "./enclosure-cases.ts";
import { operatorCases } from "./operator-cases.ts";
import { cases as original, numerator, slotChecks, tex } from "./cases.ts";
import { distributed } from "./distribution.ts";
import { restored } from "./slot-motion.ts";
import { layout, LayoutGap, opticalLayout, type OpticalScale } from "./layout.ts";
import { draw, mountSlot } from "./ink.ts";
import { katexHtml, loadMathJax, mathJaxSvg } from "./references.ts";

const sheet = document.querySelector<HTMLElement>("#sheet")!;
const status = document.querySelector<HTMLElement>("#status")!;
const form = document.querySelector("form")!;
const size = form.querySelector<HTMLInputElement>("#size")!;
const display = form.querySelector<HTMLInputElement>('[value="display"]')!;
const switches = form.querySelectorAll<HTMLInputElement>('[type="checkbox"]');
const motion = document.querySelector<HTMLTemplateElement>("#motion")!.content.querySelector("details")!;
let player: ReturnType<typeof mountSlot> | undefined;
let generation = 0;
const params = new URLSearchParams(location.search);
const requested = params.get("set");
const set = requested === "operators" || requested === "mixed" || requested === "enclosures" ? requested : "original";
const optical = set === "enclosures";
const engine = optical ? undefined :
  loadMathJax().catch((error: unknown) => error instanceof Error ? error : new Error(String(error)));
const cases = set === "operators" ? operatorCases : set === "original" ? original : enclosureCases;
const treatments = ["Full size", "94% per level", "Stop at 90%"];
if (optical || set === "mixed") {
  document.querySelector("h1")!.textContent = optical ? "How small should the inside be?" : "Mixed expressions";
  document.querySelector("header > p")!.textContent = optical ?
    "The middle column shrinks each radicand and each pair’s contents by 6%. The last stops at 90% and keeps the smallest index at half an em. Compare the x and the deepest subscript." :
    "Inspect the full-size interior next to both reference engines. Try the same formulas with smaller interiors.";
  const alternative = document.createElement("a");
  alternative.textContent = optical ? "Compare with KaTeX and MathJax" : "Compare three KP sizes";
  alternative.id = "alternative";
  document.querySelector("header > p")!.append(" ",alternative);
  if (optical) {
    document.querySelectorAll(".heading span:not(#count)").forEach((node,i) => { node.textContent = treatments[i]!; });
    document.querySelector(".notes p")!.textContent =
      "All three columns use KP geometry with the same outer em size. The overlay shows the full-size reading. Guides measure reserved space. No expression is scaled to fit its column.";
  }
}
document.querySelector(`[data-set="${set}"]`)!.setAttribute("aria-current", "page");
if (set === "operators") {
  document.querySelector("h1")!.textContent = "Large operators";
  document.querySelector("header > p")!.innerHTML = `Compare each sign to its body at the same em size.
    Switch styles to check the bounds. <a href="night.html?view=near-misses&at=1000">See the quotient in motion.</a>`;
}

function element(tag: string, cls: string, text = "") {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
}

function cell(label: string, art: SVGSVGElement | HTMLElement | Error, copy?: Node) {
  const node = element("div", "cell");
  node.setAttribute("role", "group");
  node.setAttribute("aria-label", label);
  node.append(element("span", "mobile-label", label));
  if (art instanceof Error) {
    node.append(element("span", art instanceof LayoutGap ? "gap" : "failure", art.message));
    return node;
  }
  const scroll = element("div", "scroll");
  const surface = element("div", "surface");
  const ink = element("span", "ink");
  const pin = element("span", "pin");
  ink.append(art, pin);
  surface.append(ink, element("span", "bounds"));
  if (copy instanceof SVGSVGElement) {
    const overlay = element("span", "overlay");
    overlay.style.setProperty("--kp-top", copy.viewBox.baseVal.y / 1000 + "em");
    overlay.append(copy);
    surface.append(overlay);
  }
  scroll.append(surface);
  node.append(scroll, element("span", "metrics"));
  return node;
}

// Isolate browser reads to reference inspection. Align on the inline baseline
// marker, using the outer TeX struts or SVG viewport, never glyph ink bounds.
function measure() {
  const em = size.valueAsNumber;
  const visible = [...sheet.querySelectorAll<HTMLElement>(".columns.case")]
    .filter(row => !row.closest("details:not([open])"));
  const rows = visible.map(row => {
    const cells = [...row.querySelectorAll<HTMLElement>(".surface")].map(surface => {
      const ink = surface.querySelector<HTMLElement>(".ink")!;
      const rect = ink.getBoundingClientRect();
      const baseline = ink.querySelector(".pin")!.getBoundingClientRect().top;
      const boxes = [...ink.querySelectorAll(":scope > svg, :scope > .katex > .katex-html > .base > .strut")]
        .map(b => b.getBoundingClientRect());
      const rise = (baseline - Math.min(...boxes.map(b => b.top))) / em;
      const depth = (Math.max(...boxes.map(b => b.bottom)) - baseline) / em;
      const width = rect.width / em;
      if (!Number.isFinite(rise + depth) || width <= 0) throw new Error("No layout bounds for " + row.id);
      return { surface, rise, depth, width, offset: (baseline - rect.top) / em };
    });
    return { row, cells };
  });
  for (const { row, cells } of rows) {
    const rise = Math.max(...cells.map(c => c.rise));
    const depth = Math.max(...cells.map(c => c.depth));
    const width = Math.max(...cells.map(c => c.width));
    row.style.setProperty("--rise", rise + "em");
    row.style.setProperty("--depth", depth + "em");
    row.style.setProperty("--extent", width + "em");
    for (const c of cells) {
      const { surface } = c;
      surface.style.setProperty("--offset", c.offset + "em");
      surface.style.setProperty("--ascent", c.rise + "em");
      surface.style.setProperty("--height", c.rise + c.depth + "em");
      surface.style.setProperty("--width", c.width + "em");
      surface.closest(".cell")!.querySelector(".metrics")!.textContent =
        "W " + c.width.toFixed(2) + "   ↑ " + c.rise.toFixed(2) + "   ↓ " + c.depth.toFixed(2);
    }
  }
}

async function render() {
  const ticket = ++generation;
  const large = display.checked;
  sheet.setAttribute("aria-busy", "true");
  const jax = await engine;
  const fragment = document.createDocumentFragment();
  const checks = document.createDocumentFragment();
  for (const [index, specimen] of [...cases, ...(set === "original" ? slotChecks : [])].entries()) {
    if (ticket !== generation) return;
    const row = element("section", "case columns");
    row.id = specimen.id;
    const description = element("div", "description");
    const link = document.createElement("a");
    link.href = "#" + specimen.id;
    const slotCheck = index >= cases.length;
    link.textContent = slotCheck ? "01" + String.fromCharCode(97 + index - cases.length) :
      String(index + 1).padStart(2, "0");
    link.setAttribute("aria-label", "Link to " + specimen.title);
    description.append(link, element("h2", "", specimen.title), element("p", "", specimen.question));
    const source = tex(specimen.notation);
    function renderKP(mode: OpticalScale) {
      const style = large ? "display" : "text";
      try {
        return draw(set === "original" ? layout(specimen.notation,style) : opticalLayout(specimen.notation,style,mode));
      } catch (error) {
        if (!(error instanceof LayoutGap)) throw error;
        return error;
      }
    }
    const probe = renderKP("standard");
    const overlay = () => probe instanceof LayoutGap ? undefined : probe.cloneNode(true);
    const ka = katexHtml(source, large);
    if (optical) {
      // Supply a single selectable reading without counting a fourth layout.
      if (!(ka instanceof Error)) {
        const spoken = ka.querySelector(".katex-mathml");
        if (spoken) description.append(spoken);
      }
      row.append(description, cell(treatments[0]!, probe), cell(treatments[1]!, renderKP("nested"),overlay()),
        cell(treatments[2]!, renderKP("bounded"),overlay()));
    } else {
      const mj = !jax || jax instanceof Error ? jax ?? new Error("MathJax unavailable") : await mathJaxSvg(jax, source, large)
        .catch((error: unknown) => error instanceof Error ? error : new Error(String(error)));
      row.append(description, cell("KP prototype", probe), cell("KaTeX", ka, overlay()), cell("MathJax", mj, overlay()));
    }
    row.append(element("code", "source", source));
    (slotCheck ? checks : fragment).append(row);
  }
  if (ticket !== generation) return;
  const firstLoad = ticket === 1;
  sheet.replaceChildren(fragment);
  if (set === "original") attachMotion(large, checks);
  const target = firstLoad && location.hash ? document.getElementById(location.hash.slice(1)) : null;
  if (target && motion.contains(target)) motion.open = true;
  await document.fonts.ready;
  if (ticket !== generation) return;
  measure();
  target?.scrollIntoView();
  sheet.setAttribute("aria-busy", "false");
  const gaps = sheet.querySelectorAll(".gap").length;
  const failures = sheet.querySelectorAll(".failure").length;
  status.textContent = gaps + " unsupported KP case" + (gaps === 1 ? "" : "s") + " · " +
    (failures ? failures + " reference errors" : optical ? "Three KP treatments" : "Both reference engines rendered every case");
}

function attachMotion(large: boolean, checks: DocumentFragment) {
  const position = player?.position() ?? (location.hash === "#distribution" ? restored : 0);
  const pair = katexHtml(tex(numerator) + "\\longrightarrow " + tex(distributed), large);
  if (pair instanceof Error) throw pair;
  motion.querySelector(".pair")!.replaceChildren(pair);
  player?.dispose();
  motion.querySelector(".slot-checks")!.replaceChildren(checks);
  sheet.querySelector("#slot")!.after(motion);
  const transport = motion.querySelector<HTMLElement>(".transport")!;
  motion.querySelector(".demo .gap")?.remove();
  try {
    player = mountSlot(motion, large, position);
    transport.hidden = false;
  } catch (error) {
    if (!(error instanceof LayoutGap)) throw error;
    // A rejected pairing must leave the independent reference rows usable.
    player = undefined;
    transport.hidden = true;
    transport.after(element("p", "gap", "Motion unavailable at " + error.path + ". " + error.message));
  }
}

function update() {
  render().catch(error => {
    sheet.setAttribute("aria-busy", "false");
    status.textContent = "Comparison interrupted. " + String(error);
    status.classList.add("failure");
  });
}

function settings() {
  document.documentElement.style.setProperty("--em", size.value + "px");
  form.querySelector("output")!.value = size.value + " px";
  const params = new URLSearchParams();
  if (set !== "original") params.set("set", set);
  if (!display.checked) params.set("style", "inline");
  if (size.value !== size.defaultValue) params.set("size", size.value);
  switches.forEach(input => {
    document.body.classList.toggle("show-" + input.id, input.checked);
    if (input.checked) params.set(input.id, "1");
  });
  history.replaceState(null, "", location.pathname + (params.size ? "?" + params : "") + location.hash);
  const alternative = document.querySelector<HTMLAnchorElement>("#alternative");
  if (alternative) {
    params.set("set", optical ? "mixed" : "enclosures");
    alternative.href = "?" + params + location.hash;
  }
}

if (params.get("style") === "inline") form.querySelector<HTMLInputElement>('[value="text"]')!.checked = true;
if (params.has("size")) size.value = params.get("size")!;
switches.forEach(input => { input.checked = params.has(input.id); });
document.querySelector("#count")!.textContent = cases.length + " cases";
form.oninput = event => {
  settings();
  if (event.target === size) measure();
  if (event.target instanceof HTMLInputElement && event.target.name === "style") update();
};
window.addEventListener("hashchange",settings);
motion.addEventListener("toggle", () => { if (motion.open) measure(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) player?.pause(); });
window.addEventListener("pagehide", event => {
  if (event.persisted) return player?.pause();
  // Visibility changes can arrive after pagehide. Disconnect the retiring
  // player and prevent an outstanding typeset from mounting a successor.
  generation++;
  player?.dispose();
  player = undefined;
});
settings();
update();
