import { cases, slotChecks, tex } from "../cases.ts";
import { draw } from "../ink.ts";
import { layout, LayoutGap } from "../layout.ts";
import { lesson, readFormula, type Formula } from "../latex/meaning.ts";
import { description as calculusDescription } from "../latex/calculus.ts";
import { project } from "../latex/projection.ts";
import { importedStep } from "../latex/rewrite.ts";
import { createKpScalarParameter } from "../../../math/typed-semantic-math.ts";
import { button } from "./dom.ts";
import { directEquation } from "./equation.ts";
import { slotView } from "./slot-view.ts";
import "./latex-input.css";

const options = [
  ...[...cases, ...slotChecks].map(s => ({ title: s.title, source: tex(s.notation) })),
  { title: "Function or product?", source: "f(x)" },
  { title: "Minus before a power", source: "-x^2" },
  { title: "Group the minus", source: "(-x)^2" }
];

const page = `<div class="pairing importer">
  <section class="panel">
    <div class="controls"><label class="eyebrow" for="specimen">Example</label>
      <select id="specimen"></select></div>
    <label for="latex">LaTeX</label>
    <textarea id="latex" rows="3" spellcheck="false" maxlength="1024"></textarea>
    <div class="controls"><button class="primary" id="read">Read LaTeX</button>
      <button id="direct">Build a(b + c) directly</button></div>
    <p class="note" role="status" id="feedback"></p>
    <details><summary>Lesson vocabulary</summary>
      <p class="note">Adjacent letters are factors. The lesson declares a, b, c, d, y, z and S as scalars.
        Try f(x) with each choice below.</p>
      <label>Meaning of f <select id="declaration">
        <option value="open">Undeclared</option><option value="factor">Scalar</option>
        <option value="sine">Sine function</option></select></label>
    </details>
  </section>
  <section class="panel">
    <span class="eyebrow" id="route"></span>
    <div class="preview"></div>
    <p id="diagnosis" class="note"></p>
    <div class="controls" id="copies"></div>
  </section>
  </div>
  <section class="panel source-inspect">
    <h2 id="meaning"></h2>
    <p id="explain" class="note"></p>
    <div class="controls" id="symbols"></div>
    <p id="detail"></p>
  </section>`;

function description(r: Formula) {
  switch (r.value.kind) {
    case "integral":case "limit":case "derivative": return ["Calculus · "+r.value.kind,calculusDescription(r.value)] as const;
    case "symbolic": return ["Written structure", r.value.reason] as const;
    case "typed-matrix": return ["Matrix", r.value.rowCount + " rows × " + r.value.columnCount + " columns of scalar entries."] as const;
    case "typed-equation": return ["Scalar equation", "Each side has its own expression. Select a letter to locate it in the source."] as const;
    case "scalar-expression": {
      const type = r.value.expression.kind;
      const detail = type === "negate" ? "The sign acts on the whole expression that follows it." :
        type === "power" ? "The exponent acts on the grouped base." :
        type === "multiply" ? "Juxtaposition means multiplication here." : "Select a letter to locate it in the source.";
      return ["Scalar expression · " + type, detail] as const;
    }
  }
}

export function mount(root: HTMLElement) {
  root.innerHTML = page;
  const at = (s: string) => root.querySelector<HTMLElement>(s)!;
  const source = root.querySelector("textarea")!;
  const menu = root.querySelector<HTMLSelectElement>("#specimen")!;
  const declaration = root.querySelector<HTMLSelectElement>("#declaration")!;
  const stage = at(".preview"), feedback = at("#feedback"), detail = at("#detail");
  const copies = at("#copies"), symbols = at("#symbols");
  let player: ReturnType<typeof slotView> | undefined;
  options.forEach((o,i) => menu.add(new Option(o.title,String(i))));
  const edited = new Option("Edited input", "edited");
  edited.disabled = true;
  menu.add(edited);
  function select(r: Formula, start: number, end: number, text: string) {
    if (source.value !== r.source) {
      feedback.textContent = "The draft changed. Read it again to locate the new characters.";
      return;
    }
    source.focus({ preventScroll: true });
    source.setSelectionRange(start, end);
    detail.textContent = text + " · character " + (start + 1);
    feedback.textContent = detail.textContent;
  }
  function reset(route: string) {
    player?.dispose();
    player = undefined;
    copies.replaceChildren();
    symbols.replaceChildren();
    stage.replaceChildren();
    stage.removeAttribute("aria-label");
    stage.removeAttribute("role");
    at("#diagnosis").textContent = detail.textContent = feedback.textContent = "";
    at("#route").textContent = route;
    source.removeAttribute("aria-invalid");
  }
  function direct() {
    reset("Direct construction");
    const { intent } = directEquation();
    player = slotView(stage);
    at("#meaning").textContent = "Scalar equation";
    at("#explain").textContent = "A typed product and sum supply the numerator. The lesson requires d ≠ −1. There are no source characters to select.";
    at("#diagnosis").textContent = "One source occurrence, two verified descendants.";
    intent.targetEntityIds.forEach((id,i) => button(copies, "a in " + (i ? "ac" : "ab"), () => {
      player?.seek(1);
      detail.textContent = id + " ← " + intent.sourceEntityIds[0];
    }));
  }
  function show(r: Formula) {
    reset("Read from LaTeX");
    const [meaning, caption] = description(r);
    at("#meaning").textContent = meaning;
    at("#explain").textContent = caption;
    for (const { written, role, declaration: def, binder } of r.symbols) {
      const label = binder ? "bound by the index at character " + (binder.start + 1) :
        def?.role ?? (role === "binding" ? "local variable declaration" : "free name");
      const b = button(symbols, written.name, () => select(r, written.start, written.end, written.name + " · " + label));
      b.setAttribute("aria-label", written.name + ", " + label + ", character " + (written.start + 1));
    }
    const rewrite = importedStep(r);
    if (rewrite.kind === "verified") {
      player = slotView(stage, undefined, true, rewrite.step);
      at("#diagnosis").textContent = "Distributive law verified. Both forms require d ≠ −1.";
      const products = rewrite.step.target.terms.map(p => p.factors.map(f => f.name).join(""));
      rewrite.descendants.forEach((item,i) => {
        // Equal spellings still denote two selectable target occurrences.
        const position = products[0] === products[1] ? " · product " + (i + 1) : "";
        const label = item.span.name + " in " + products[i] + position;
        button(copies, label, () => {
          player?.seek(1);
          select(r, item.span.start, item.span.end, label + " ← original factor " + item.span.name);
        });
      });
      return;
    }
    at("#diagnosis").textContent = "Static reading. This animation needs " + rewrite.expected + ".";
    try {
      const art = draw(layout(project(r.written)));
      stage.setAttribute("role", "img");
      stage.setAttribute("aria-label", r.source);
      stage.append(art);
    } catch (error) {
      if (!(error instanceof LayoutGap)) throw error;
      stage.textContent = "Layout limit · " + error.message;
    }
  }
  function read() {
    const names = new Map(lesson);
    if (declaration.value === "factor") names.set("f", { role: "factor",
      value: createKpScalarParameter({ id: "lesson.f", name: "f" }) });
    if (declaration.value === "sine") names.set("f", { role: "sine function", value: { kind: "unary", name: "sin" } });
    const r = readFormula(source.value, names);
    if (r.kind === "read") return show(r);
    player?.pause();
    source.setAttribute("aria-invalid", "true");
    feedback.textContent = "At character " + (r.offset + 1) + " · " + r.message + " Kept the previous reading.";
    source.focus({ preventScroll: true });
    source.setSelectionRange(r.offset, r.offset + 1);
  }
  function example() {
    source.value = options[menu.selectedIndex]!.source;
    read();
  }
  at("#direct").onclick = direct;
  at("#read").onclick = read;
  menu.onchange = example;
  declaration.onchange = read;
  source.oninput = () => {
    player?.pause();
    menu.value = edited.value;
    feedback.textContent = "Draft edited. Choose Read LaTeX to update the preview.";
  };
  example();
  return { pause() { player?.pause(); }, dispose() {
    player?.dispose();
    menu.onchange = declaration.onchange = source.oninput = null;
    at("#direct").onclick = at("#read").onclick = null;
    copies.replaceChildren();
    symbols.replaceChildren();
  } };
}
