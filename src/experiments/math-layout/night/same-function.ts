import { createKpReaderSemanticFocusService } from "../../../reader/runtime/semantic-focus.ts";
import { initial, readings, sampleInputs, sampleLinks, type Input, type Settings } from "./equation.ts";
import { button, number, svg } from "./dom.ts";
import { slotView } from "./slot-view.ts";
import "./same-function.css";

// Fixed coordinates for all readings, including the constant line when a = 0.
const x = (b: number) => 44 + (b + 2) * 76;
const y = (value: number) => 18 + (14 - value) * 14;
const width = 460, height = 298;
function graph(container: HTMLElement) {
  const axes = svg(container, "svg", { viewBox: "0 0 " + width + " " + height, "aria-hidden": "true" });
  const grid = svg(axes, "g", { stroke: "var(--axis)", "stroke-width":1.5 });
  for (let level = -4; level <= 14; level += 2) {
    svg(grid, "line", { x1: x(-2), x2: x(-2) + 4, y1: y(level), y2: y(level) });
    svg(axes, "text", { x: 31, y: y(level) + 5, "text-anchor": "end" }, number(level));
  }
  for (let b = -2; b <= 3; b++) {
    svg(grid, "line", { x1: x(b), x2: x(b), y1: y(-4), y2: y(-4) - 4 });
    svg(axes, "text", { x: x(b), y: y(-4) + 22, "text-anchor": "middle" }, number(b));
  }
  svg(axes, "path", { d: `M${x(-2)} ${y(0)}H${x(3)}M${x(0)} ${y(14)}V${y(-4)}`, stroke: "var(--axis)", "stroke-width":1.5, fill:"none" });
  svg(axes, "text", { x: x(3) + 12, y: y(0) + 5, "font-style": "italic" }, "b");
  svg(axes, "text", { x: x(0) + 10, y: y(14) - 4, "font-style": "italic" }, "y");
  const guide = svg(axes, "path", { stroke: "var(--accent)", "stroke-dasharray": "5 4", "stroke-width":2.5, fill: "none" });
  const line = svg(axes, "line", { x1: x(-2), x2: x(3), stroke: "var(--ink)", "stroke-width": 4, "stroke-linecap":"round" });
  return { guide, line };
}

function sampleTable(node: HTMLElement, plot: HTMLElement, select: (b: Input) => void) {
  const links = sampleLinks();
  return sampleInputs.map((b, i) => {
    const identity = links.identities[i]!;
    const point = button(plot, "", () => select(b));
    point.className = "point";
    point.style.left = x(b) / width * 100 + "%";
    const row = document.createElement("tr");
    const input = document.createElement("th");
    input.scope = "row";
    const choice = button(input, number(b), () => select(b));
    row.append(input);
    const output = row.insertCell(), diff = row.insertCell();
    row.onclick = event => { if (event.target !== choice) select(b); };
    point.id = identity.memberIds[0]!;
    choice.id = identity.memberIds[1]!;
    choice.setAttribute("aria-label", "Select b = " + b);
    node.append(row);
    return { id: identity.id, point, row, output, diff, choice };
  });
}

const page = `<div class="pairing linked">
    <section class="panel">
      <div class="controls readout"><span class="eyebrow">01 &nbsp; Rewrite</span>
        <a class="see-values" href="#points" aria-label="Go to graph and values"></a></div>
      <div id="notation"></div>
      <div class="line">
        <span class="eyebrow">02 &nbsp; Change a parameter</span>
        <div class="change-c">
          <label for="parameter"><i>c</i> = <output for="parameter">3</output></label>
          <input id="parameter" type="range" min="3" max="5" step=".05" value="3">
          <button type="button" id="end-c">Set c to 5</button>
        </div>
        <p class="note" id="binding"></p>
        <details class="exceptions"><summary>Try a zero factor or a zero denominator</summary>
          <div class="controls">
            <label><input type="checkbox" id="zero"> Set <i>a</i> = 0</label>
            <label><input type="checkbox" id="invalid"> Set <i>d</i> = −1</label>
          </div>
        </details>
      </div>
    </section>
    <section class="panel witness" id="points" aria-label="Graph and table">
      <div class="controls readout"><span class="math" id="line"></span>
        <strong id="selection" aria-live="polite"></strong></div>
      <p class="note" id="domain" role="status" hidden></p>
      <div id="values"><figure class="plot" aria-label="Graph of y against b"></figure>
        <table><caption>Choose a point or row. Change is measured from <i>c</i> = 3.</caption>
          <thead><tr><th><i>b</i></th><th><i>y</i></th><th>Change in <i>y</i></th></tr></thead>
          <tbody></tbody>
        </table>
        <a class="see-values" href="#notation">Back to the equation ↑</a>
      </div>
    </section>
  </div>
  <div class="observation"><strong id="result"></strong> <span id="reason"></span></div>`;

function observation(reading: ReturnType<typeof readings>, progress: number): [string, string] {
  if (reading.kind === "undefined") return ["No numerical comparison.", "The symbolic rewrite needs d ≠ −1."];
  if (progress > 0 && progress < .75)
    return ["The numerator is still part of the equation.", "The graph and table use the complete expression throughout the lift."];
  if (reading.slope === 0) return ["Even changing c leaves this line still.", "Multiplying by zero makes the numerator zero. Only z remains."];
  const change = reading.rows[0]!.change;
  if (change !== 0) return ["Every output rises by " + number(change) + ".", "Each unit of c adds a / (d + 1) = 2. The slope stays at 2."];
  if (progress === 1) return ["The line stayed still.", "Distributing gives the same value for every b. The table shows three examples."];
  if (progress > .75) return ["The second a travels to c.", "The two products have the same sum as the original numerator."];
  return ["Will the selected point move?", "Press Play to distribute a. Then drag c while the equation holds still."];
}

export function mount(root: HTMLElement) {
  root.innerHTML = page;
  const at = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const input = (id: string) => root.querySelector<HTMLInputElement>(id)!;
  const plot = at(".plot"), { guide, line } = graph(plot);
  const parameter = input("#parameter"), zero = input("#zero"), invalid = input("#invalid");
  const settings = (): Settings => ({ ...initial, a: zero.checked ? 0 : 4,
    c: parameter.valueAsNumber, d: invalid.checked ? -1 : 1 });
  const samples = sampleTable(at("tbody"), plot, b => focus.set("story", ["sample." + b]));
  const focus = createKpReaderSemanticFocusService(samples.map(s => s.id));
  focus.set("story", ["sample.0"]);
  let reading = readings(settings());
  let progress = 0;

  function explain() {
    const [heading, reason] = observation(reading, progress);
    const title = at("#result");
    if (title.textContent !== heading) {
      title.textContent = heading;
      at("#reason").textContent = reason;
    }
  }

  function update() {
    const values = settings();
    reading = readings(values);
    at("#binding").textContent = "a = " + values.a + "    ·    d = " + number(values.d) + "    ·    z = −2";
    at("output").textContent = number(values.c);
    at("#end-c").textContent = values.c === 5 ? "Reset c" : "Set c to 5";
    const gap = reading.kind === "undefined";
    at("#domain").hidden = !gap;
    at("#values").hidden = gap;
    explain();
    if (reading.kind === "undefined") {
      at("#line").textContent = "Undefined";
      at("#selection").textContent = "";
      at(".see-values").textContent = "Undefined ↓";
      at("#domain").textContent = reading.reason;
      return;
    }
    at("#domain").textContent = "";
    at("#line").textContent = values.a ? "y = " + number(reading.slope) + "b + " + number(reading.intercept) : "y = −2";
    line.setAttribute("y1", String(y(reading.evaluate(-2))));
    line.setAttribute("y2", String(y(reading.evaluate(3))));
    const chosen = focus.getSnapshot().objectRefs[0];
    for (const [index, sample] of samples.entries()) {
      const { b, y: value, change } = reading.rows[index]!;
      const selected = sample.id === chosen;
      const pair = "(" + number(b) + ", " + number(value) + ")";
      sample.point.style.top = y(value) / height * 100 + "%";
      sample.point.setAttribute("aria-label", "Select point " + pair);
      sample.output.textContent = number(value);
      sample.diff.textContent = (change > 0 ? "+" : "") + number(change);
      for (const control of [sample.choice, sample.point]) control.setAttribute("aria-pressed", String(selected));
      sample.row.classList.toggle("chosen", selected);
      if (selected) {
        at("#selection").textContent = pair;
        at(".see-values").textContent = pair + " ↓";
        guide.setAttribute("d", `M${x(b)} ${y(0)}V${y(value)}H${x(0)}`);
      }
    }
  }

  const slot = slotView(at("#notation"), p => { progress = p; explain(); });
  focus.subscribe(update);
  const edit = () => { slot.pause(); update(); };
  parameter.oninput = zero.onchange = invalid.onchange = edit;
  at("#end-c").onclick = () => { parameter.value = parameter.value === "5" ? "3" : "5"; edit(); };
  update();
  return { pause: slot.pause, dispose() {
    slot.dispose();
    focus.dispose();
    parameter.oninput = zero.onchange = invalid.onchange = null;
    at("#end-c").onclick = null;
    for (const { point, row, choice } of samples) point.onclick = row.onclick = choice.onclick = null;
  } };
}
