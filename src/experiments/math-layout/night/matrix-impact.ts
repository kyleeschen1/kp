import { button, number } from "./dom.ts";
import { edit, weight, product, impact } from "./matrix-example.ts";
import { timeline } from "./timeline.ts";
import "./matrix-impact.css";

const signed = (n: number) => (n > 0 ? "+" : "") + number(n);
const pairText = (v: number) => v < 0 ? "(" + number(v) + ")" : number(v);
const sub = (index: number) => String.fromCodePoint(8321+index);
const label = (letter: string,i: number,j: number) => letter + sub(i) + sub(j);

export function mount(root: HTMLElement) {
  root.innerHTML = `<section class="panel impact">
    <div class="matrix-trio">
      <figure><figcaption>A <small>2 × 3</small></figcaption><div class="cells"></div></figure>
      <span aria-hidden="true">×</span>
      <figure><figcaption>B <small>3 × 3</small></figcaption><div class="cells"></div></figure>
      <span aria-hidden="true">=</span>
      <figure><figcaption>C = AB <small>Choose an output</small></figcaption><div class="cells"></div></figure>
    </div>
    <div class="adjust line">
      <div class="change-a"></div>
      <div><div class="controls" id="weight"><span>Weight</span></div>
        <p class="note">Differences always compare with a₂₃ = 1 at the chosen weight.</p></div>
    </div>
  </section>
  <div class="impact detail">
    <section class="panel">
      <p class="eyebrow" id="dot-title"></p>
      <div id="dot"></div><p id="reason"><span role="status"></span> <span></span></p>
    </section>
    <section class="panel">
      <p class="eyebrow">Change in row 2 of C</p>
      <div id="deltas"></div>
      <p class="note" id="shift"></p>
    </section>
  </div>
  <details class="line"><summary>How to read this example</summary>
    <p class="note">Teal marks the selected row of A and column of B. The outlined entries are the two controls.
      Each term pairs one element from that row with one from that column. The grids use one-based labels.
      These are labeled tables. The comparison sheet still reports its tall bracket gap.</p></details>`;
  const at = (css:string) => root.querySelector<HTMLElement>(css)!;
  let selected = product.cell(1,1), b32:0|1 = 0;
  function update() { player.pause(); paint(player.position()); }
  const setWeight = ([0,1] as const).map(v => button(at("#weight"),"b₃₂ = " + v,() => {
    b32 = v; update();
  }));
  const grids = root.querySelectorAll<HTMLElement>(".cells");
  const entries = [product.left, product.right, product.result].flatMap((matrix,index) => {
    const host = grids[index]!;
    const symbol = ["a","b","c"][index]!;
    host.setAttribute("role","group");
    host.setAttribute("aria-label","Matrix " + symbol.toUpperCase());
    return matrix.rows.flatMap((row,i) => row.map((source,j) => {
      const output = matrix === product.result ? product.cell(i,j) : undefined;
      const target = output ? button(host,"",() => { selected = output; update(); }) : document.createElement("span");
      if (!output) host.append(target);
      target.dataset["cell"] = symbol + (i+1) + (j+1);
      target.dataset["source"] = source.id;
      if (source === edit || source === weight) target.classList.add("input");
      const name = label(symbol,i,j);
      const value = document.createElement("span");
      const index = document.createElement("small");
      index.textContent = name;
      target.append(value, index);
      const prefix = symbol + " row " + (i+1) + " column " + (j+1);
      return { target, source, output, value, prefix };
    }));
  });
  const parts = selected.dot.pairs.map(({index}) => {
    const term = document.createElement("div");
    term.innerHTML = `<small>k = ${index+1}</small><strong></strong><span></span>`;
    if (index) {
      const plus = document.createElement("span");
      plus.textContent = "+";
      at("#dot").append(plus);
    }
    at("#dot").append(term);
    return term;
  });
  const result = document.createElement("strong");
  at("#dot").append(result);
  const bars = product.rows[1]!.map(cell => {
    const name = label("c",cell.rowIndex,cell.columnIndex);
    const node = button(at("#deltas"),"",() => { selected = cell; update(); });
    node.innerHTML = `<span>Δ${name}</span><i><b></b></i><strong></strong>`;
    return {cell,node};
  });
  function paint(p:number) {
    const { value, change } = impact(p,b32);
    setWeight.forEach((node,v) => node.setAttribute("aria-pressed",String(b32 === v)));
    for (const entry of entries) {
      const { source, output, target } = entry;
      const n = number(value(source));
      if (entry.value.textContent !== n) entry.value.textContent = n;
      const relation = selected.dot.pairs.find(pair => pair.left === source || pair.right === source);
      target.classList.toggle("context", !!relation);
      if (output) {
        const {role,delta} = change(output);
        target.dataset["relation"] = role;
        target.setAttribute("aria-pressed",String(selected === output));
        target.setAttribute("aria-label",entry.prefix + ", " + n + ", change " + signed(delta));
      }
    }
    const name = label("c",selected.rowIndex,selected.columnIndex);
    const { term, role, start, end, delta } = change(selected);
    at("#dot-title").textContent = name + "   ·   Row " + (selected.rowIndex+1) + " meets column " + (selected.columnIndex+1);
    selected.dot.pairs.forEach((pair,k) => {
      const node = parts[k]!;
      node.dataset["pair"] = pair.product.id;
      node.classList.toggle("uses",pair === term);
      node.querySelector("strong")!.textContent = pairText(value(pair.left)) + " · " + pairText(value(pair.right));
      node.querySelector("span")!.textContent = number(value(pair.product));
    });
    result.textContent = "= " + number(end);
    const reason = !term ? "Outside the edit. This row uses a₁₃ in the last term." :
      role === "zero" ? "Zero weight. The last term includes a₂₃, but b₃₂ multiplies it by zero." :
      "The last term uses a₂₃ with weight " + number(value(term.right)) + ".";
    const status = at("#reason span");
    if (status.textContent !== reason) status.textContent = reason;
    at("#reason span:last-child").textContent = name + " goes from " + number(start) + " to " +
      number(end) + " (Δ " + signed(delta) + ").";
    for (const {cell,node} of bars) {
      const { delta: d } = change(cell);
      node.setAttribute("aria-pressed",String(selected === cell));
      node.querySelector("strong")!.textContent = signed(d);
      const bar = node.querySelector("b")!;
      bar.style.width = (Math.abs(d)/8 * 50) + "%";
      bar.classList.toggle("negative", d < 0);
    }
    at("#shift").textContent = "Multiply row 3 of B by the edit (" + signed(value(edit)-1) +
      "). Row 1 of C stays fixed during this edit.";
  }
  const player = timeline(at(".change-a"), {
    id:"input-change", label:"Raise a₂₃ by two", durationMs:2600,
    stops:["a₂₃ = 1","a₂₃ = 2","a₂₃ = 3"],
    reading: beat => "Δa₂₃ = " + signed(Math.round(beat*10)/10),
    paint
  });
  return { pause:player.pause, dispose() {
    player.dispose();
    for (const node of root.querySelectorAll("button")) node.onclick = null;
  } };
}
