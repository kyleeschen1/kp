import { distributionMs } from "../lesson-time.ts";
import "katex/dist/katex.css";
import { draw } from "../ink.ts";
import { button, svg } from "./dom.ts";
import { comparison } from "./reference-pair.ts";
import { timeline } from "./timeline.ts";
import { wholePlan, wholeFrame } from "./whole-motion.ts";
import { wholeAfter, wholeBefore } from "./whole-step.ts";
import "./whole-factor.css";

const roles = ["quotient","numerator","bar","denominator","addend"] as const;
type Selection = typeof roles[number];
const captions: Record<Selection, [string,string]> = {
  quotient: ["The common factor", "The fraction multiplies both terms. Each copy keeps its own bar, numerator and denominator together."],
  numerator: ["Two numerators, one origin", "The x above either bar comes from the numerator. The x on the baseline came from the sum."],
  bar: ["The bar belongs to the quotient", "Each division has its own horizontal rule. On reversal the two rules return to one."],
  denominator: ["The denominator travels too", "Both q’s refer to the same original denominator. The step requires q ≠ 0."],
  addend: ["One x stays on the baseline", "This is the first addend. It moves beside the first fraction and never branches."]
};
const choices: Record<Selection,string> = {
  quotient: "Whole fraction", numerator: "Top x", bar: "Bar", denominator: "Bottom q", addend: "Addend x"
};

export function mount(root: HTMLElement) {
  const plan = wholePlan();
  root.innerHTML = `<div class="pairing whole">
    <section class="panel">
      <span class="eyebrow">Distribute &nbsp; · &nbsp; q ≠ 0</span>
      <div role="img" class="bundle" aria-label="x over q times the sum of x and c becomes x over q times x, plus x over q times c."></div>
      <div class="slider"></div>
    </section>
    <section class="panel trace">
      <div class="eyebrow">Follow a part</div>
      <div class="controls" id="parts"></div>
      <div class="controls" id="side"></div>
      <div class="line"><h2></h2><p></p></div>
      <p class="note" id="identity"></p>
    </section></div>`;
  const at = (css: string) => root.querySelector<HTMLElement>(css)!;
  const ink = draw(plan.box);
  const marks = [...ink.querySelectorAll<SVGElement>("[data-instance]")];
  const nodes = marks.map((mark,i) => {
    const edge = plan.tracks[i]!;
    const node = svg(ink,"g",{ "data-bundle": edge.bundle, "data-member": edge.member,
      "data-from": edge.from, "data-to": edge.to ?? "" });
    node.append(mark);
    const member = edge.member;
    if (member === "numerator" || member === "bar" || member === "denominator" || member === "addend") {
      node.classList.add("pick");
      node.onclick = () => { player.pause(); side = edge.bundle === "second" ? "second" : "first"; choose(member); };
    }
    return node;
  });
  at(".bundle").append(ink);
  let side: "first" | "second" = "first", selection: Selection = "quotient", split = false;
  const parts = roles.map(role => button(at("#parts"), choices[role], () => choose(role)));
  const first = button(at("#side"), "First fraction", () => { side = "first"; choose(selection); });
  const second = button(at("#side"), "Second fraction", () => { side = "second"; choose(selection); });

  function choose(role: Selection) {
    selection = role;
    const branch = split ? side : "first";
    first.textContent = split ? "First fraction" : "Original fraction";
    first.disabled = second.disabled = role === "addend";
    if (!split) second.disabled = true;
    first.setAttribute("aria-pressed", String(role !== "addend" && branch === "first"));
    second.setAttribute("aria-pressed", String(role !== "addend" && branch === "second"));
    parts.forEach((node,i) => node.setAttribute("aria-pressed", String(roles[i] === role)));
    at("h2").textContent = captions[role][0];
    at(".trace p").textContent = captions[role][1];
    if (role === "quotient") {
      const { sourceSubtreeIds, targetSubtreeIds } = plan.verified.fan;
      at("#identity").textContent = "Origin · " + sourceSubtreeIds[0] +
        (split ? "   →   " + targetSubtreeIds[branch === "first" ? 0 : 1] : "");
    }
    for (const [i,edge] of plan.tracks.entries()) {
      const family = role === "quotient" ? edge.bundle !== "context" : edge.member === role;
      const primary = family && (edge.bundle === branch || role === "addend");
      nodes[i]!.classList.toggle("picked", primary);
      nodes[i]!.classList.toggle("related", family && !primary);
      if (primary && role !== "quotient") {
        at("#identity").textContent = "Origin · " + edge.from + (split ? "   →   " + edge.to : "");
      }
    }
  }

  choose(selection);
  const player = timeline(at(".slider"), {
    id: "whole-fraction", label: "Distribute the quotient", durationMs: distributionMs,
    stops: ["Grouped", "Distributed"],
    reading: beat => beat === 0 ? "One quotient multiplies the sum." :
      beat === 1 ? "Three x’s, two different roles." : "Follow the whole quotient.",
    paint(progress) {
      const frame = wholeFrame(plan,progress);
      for (const [i,p] of frame.entries()) {
        const node = nodes[i]!;
        node.setAttribute("transform", `translate(${1000 * p.x} ${1000 * p.y})`);
        node.setAttribute("opacity", String(p.opacity));
        node.style.pointerEvents = p.opacity > 0 ? "" : "none";
      }
      const present = frame[plan.tracks.findIndex(t => t.bundle === "second")]!.opacity > 0;
      if (split !== present) { split = present; choose(selection); }
    }
  });
  const disposeReferences = comparison(root,[wholeBefore,wholeAfter]);
  return { pause: player.pause, dispose() {
    player.dispose();
    disposeReferences();
    for (const node of [...nodes, ...parts, first, second]) node.onclick = null;
  } };
}
