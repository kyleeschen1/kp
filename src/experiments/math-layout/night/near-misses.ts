import "katex/dist/katex.css";
import { splitMs } from "../lesson-time.ts";
import { button } from "./dom.ts";
import { numerators, predict, separate, transfer, type Split } from "./substitution.ts";
import { alignment } from "./substitution-ink.ts";
import { timeline } from "./timeline.ts";
import "./near-misses.css";

const method = (row: Split) => !row.a ?
  "No x term remains to match. Completing the square gives the arctangent." :
  row.r ? `${row.match} accounts for ${row.left}. The remaining ${row.r < 0 ? "−1" : "1"} contributes ${row.r < 0 ? "−R" : "R"}.` :
  row.a === 1 ? "The numerator is exactly q′. The logarithm accounts for the entire integral." :
    "Twice this numerator would match q′. Take half the logarithm.";

export function mount(root: HTMLElement) {
  root.innerHTML = `<div class="substitution"><div class="rulebook">
    <div class="integrand"><math display="inline" aria-label="Integral of N over q with respect to x">
      <mo>∫</mo><mfrac><mi>N</mi><mi>q</mi></mfrac><mspace width="0.2em"/><mi>d</mi><mi>x</mi>
    </math></div>
    <div class="math"><i>q</i> = <i>x</i>² + 2<i>x</i> + 5 = (<i>x</i> + 1)² + 4</div>
    <div class="math"><i>q</i>′ = 2<i>x</i> + 2</div>
    <div id="exercise"></div>
    <a href="course.html?view=integral">Work through 2x+3 →</a>
  </div><div class="compare">
    <section class="panel choices">
      <table aria-label="Five numerators for one denominator">
        <thead><tr><th scope="col">Top <i>N</i></th><th scope="col">Split <i>N</i></th>
          <th scope="col">Method</th><th scope="col">Result</th></tr></thead>
        <tbody></tbody>
      </table>
      <p class="note">The first row stays pinned. Add a constant to every result.</p>
      <div class="line key">
        <p><span class="math"><i>L</i> = ln <i>q</i></span><small>since <i>L</i>′ = <i>q</i>′/<i>q</i></small></p>
        <p><span class="math"><i>R</i> = ½ arctan((<i>x</i> + 1)/2)</span><small>since <i>R</i>′ = 1/<i>q</i></small></p>
      </div>
    </section>
    <section class="panel" id="working"></section>
  </div></div>`;
  const at = (query: string) => root.querySelector<HTMLElement>(query)!;
  const tbody = root.querySelector("tbody")!;
  const working = at("#working");
  const side = document.createElement("div");
  side.innerHTML = `<div class="compare-tools">
      <h2 id="current"></h2><span id="mutation"></span>
    </div>
    <div class="alignment" role="img"></div>
    <div class="transport"></div>
    <p class="note line" aria-live="polite"></p>`;
  working.append(side);
  let edited = false, active = 2, practicing = false;
  const candidate = (index: number) => {
    const input = numerators[index]!;
    return separate(input.id === "extra" && edited ? { ...input,b:2 } : input);
  };
  const sheet = numerators.map(({id},i) => {
    const tr = tbody.insertRow();
    tr.dataset["source"] = id;
    const name = document.createElement("th");
    name.scope = "row";
    tr.append(name);
    const pick = button(name,"",() => select(i));
    const split = tr.insertCell(), why = tr.insertCell(), answer = tr.insertCell();
    const term = document.createElement("span");
    const remainder = button(split,"",() => {
      select(i);
      player.seek(.5);
      side.classList.add("inspect-unit");
    });
    function renderRow() {
      const row = candidate(i);
      pick.textContent = row.numerator;
      pick.setAttribute("aria-label", row.numerator + (i === 0 ? ", pinned" : id === "extra" && edited ? ", edited" : ""));
      split.replaceChildren();
      why.textContent = practicing ? "—" : row.method;
      answer.textContent = practicing ? "?" : row.result;
      pick.disabled = practicing;
      if (practicing) { split.textContent = "—"; return; }
      term.textContent = row.match;
      split.append(term);
      if (row.r) {
        remainder.textContent = row.rest;
        remainder.setAttribute("aria-label", "Follow " + row.rest + " in " + row.numerator);
        split.append(remainder);
      }
    }
    renderRow();
    return { pick, tr, renderRow, remainder };
  });
  const change = button(at("#mutation"),"Change 3 to 2",() => {
    edited = !edited;
    sheet[2]!.renderRow();
    select(2,true);
  });
  let paint: (p: number) => void;
  function redraw() {
    const row = candidate(active);
    const host = at(".alignment");
    host.replaceChildren();
    paint = alignment(host,row);
    at("#current").textContent = "N = " + row.numerator;
    side.classList.remove("inspect-unit");
    change.hidden = active !== 2;
    change.textContent = edited ? "Restore 3" : "Change 3 to 2";
    at("#working p").textContent = method(row);
    sheet.forEach(({ tr,pick },index) => {
      tr.classList.toggle("selected",index === active);
      pick.setAttribute("aria-pressed",String(index === active));
    });
  }
  redraw();
  const player = timeline(at(".transport"), {
    id:"compare-numerators",label:"Align and integrate", durationMs:2*splitMs,
    stops:["Expand N","Align q′","Integrate"],
    reading: beat => beat === 0 ? "Write N as a sum." : beat <= 1 ? "Compare with the pinned row." :
      "Integrate each part over q.",
    paint: p => paint(p)
  });
  function select(i: number, preserve = false) {
    player.pause();
    active = i;
    redraw();
    player.seek(preserve ? player.position() : 0);
  }

  function exercise() {
    const quiz = document.createElement("div");
    quiz.innerHTML = `<p class="eyebrow">Try without the table</p>
      <h2>What if <i>N</i> = ${separate(transfer).numerator}?</h2>
      <p>Find the two coefficients in the antiderivative.</p>
      <form><label><input type="text" aria-label="Coefficient of L" maxlength="12"> L</label> +
      <label><input type="text" aria-label="Coefficient of R" maxlength="12"> R</label> + C
      <div class="controls"><button type="submit" class="primary">Check</button></div>
      <p role="status"></p></form>`;
    const status = quiz.querySelector("p[role=status]")!;
    const form = quiz.querySelector("form")!;
    const [l,r] = form.querySelectorAll("input");
    form.onsubmit = event => {
      event.preventDefault();
      status.textContent = predict([l!.value,r!.value]);
    };
    button(quiz.querySelector(".controls")!,"Show solution",() => {
      const key = separate(transfer);
      status.textContent = `${key.numerator} = ${key.match}${key.rest}. Integrating over q gives ${key.result}+C.`;
    });
    working.replaceChildren(quiz);
  }
  const toggle = button(at("#exercise"),"Try 4x+1",() => {
    player.pause();
    practicing = !practicing;
    toggle.textContent = practicing ? "Back to comparison" : "Try 4x+1";
    sheet.forEach(row => row.renderRow());
    if (practicing) exercise();
    else working.replaceChildren(side);
  });
  return { pause: player.pause, dispose() {
    player.dispose();
    for (const {pick,remainder} of sheet) pick.onclick = remainder.onclick = null;
    toggle.onclick = change.onclick = null;
    working.querySelectorAll("button").forEach(node => { node.onclick = null; });
    const form = working.querySelector("form");
    if (form) form.onsubmit = null;
  } };
}
