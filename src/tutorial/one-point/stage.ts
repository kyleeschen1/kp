import { renderKpFocusDeckAnnotation as annotation } from "../focus-deck-annotation.ts";
import { interval } from "../isolate-x/clock.ts";
import { growthPlot } from "./graph.ts";
import { growthNotation } from "./notation.ts";
import { comparison, duration, horizon, income, money, percent } from "./model.ts";
import { summary, type Settings } from "./score.ts";
import type { Frame } from "./frame.ts";

export function mountStage(stage: HTMLElement, options: Settings, signal: AbortSignal, change: () => void) {
  const { start } = options;
  stage.innerHTML = `<svg class="rw-plot" aria-hidden="true"></svg>
    <div class="rw-notation" aria-hidden="true"></div>
    <div class="growth-values kp-annotation-plane" aria-hidden="true">
      <div class="growth-lead"><span class="rw-digit"></span> ${annotation({ entityId:"lead", text:"ahead", role:"support" })}</div>
      <div class="growth-cash"><span class="rw-digit"></span> ${annotation({ entityId:"gap", text:"apart", role:"support" })}</div>
      <div class="growth-pair">${[horizon - 1, horizon].map(t =>
        '<div>' + annotation({ entityId: "year-" + t, text: "Year " + t, role: "meta" })
        + '<span class="rw-digit">' + income(start, t).ratio.toFixed(4) + '×</span></div>').join("")}</div>
    </div>
    <div class="growth-test" inert>
      <label for="duration">Years at 3% <strong></strong></label>
      <input id="duration" type="range" min="0" max="${horizon}" step="1" value="${options.years}">
      <button type="button" data-lens="income">Dollars</button>
      <button type="button" data-lens="ratio">Ratio</button>
      <output for="duration"><span></span> <span></span></output>
    </div>`;
  const get = (selector: string) => stage.querySelector<HTMLElement>(selector)!;
  const plot = growthPlot(stage.querySelector("svg")!, start);
  const surface = get(".rw-notation");
  const notation = options.route === "full" ? growthNotation(surface) : undefined;
  const lead = get(".growth-lead"), cash = get(".growth-cash"), pair = get(".growth-pair");
  const test = get(".growth-test"), slider = stage.querySelector("input")!, output = stage.querySelector("output")!;
  const buttons = stage.querySelectorAll("button");
  const update = () => {
    const { last } = comparison(start, options.years);
    get("strong").textContent = String(options.years);
    output.firstElementChild!.textContent = percent(last.lead) + " ahead";
    output.lastElementChild!.textContent = money(last.gap) + " apart";
    output.setAttribute("aria-label", summary(options));
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset["lens"] === options.lens));
  };
  update();
  slider.addEventListener("input", () => {
    options.years = duration(slider.valueAsNumber);
    update();
    change();
  }, { signal });
  for (const button of buttons) button.addEventListener("click", () => {
    options.lens = button.dataset["lens"] === "income" ? "income" : "ratio";
    update();
    change();
  }, { signal });
  // A lens change reuses the scroll morph. A new gesture, a seek or a
  // layout change takes ownership immediately, even halfway through it.
  const win = stage.ownerDocument.defaultView!;
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
  let tick = 0, rendered: Frame | undefined;
  function cancel() {
    win.cancelAnimationFrame(tick);
    tick = 0;
  }
  signal.addEventListener("abort", cancel, { once: true });
  function drawPlot(f: Frame) {
    const before = rendered;
    cancel();
    if (!before || reduced.matches || f.controls !== 1 || before.controls !== 1 ||
        f.relative === before.relative || f.cutoff !== before.cutoff) {
      plot.draw(rendered = f);
      return;
    }
    const began = win.performance.now();
    function move(now: number) {
      const p = interval(now - began, 0, 360);
      plot.draw(rendered = { ...f, relative: before!.relative + (f.relative - before!.relative) * p });
      tick = p < 1 ? win.requestAnimationFrame(move) : 0;
    }
    tick = win.requestAnimationFrame(move);
  }
  return {
    notation,
    resize() { cancel(); rendered = undefined; plot.resize(); notation?.invalidate(); },
    draw(f: Frame) {
      drawPlot(f);
      surface.style.opacity = String(f.mathOpacity);
      notation?.render(f.math);
      lead.style.opacity = String(f.advantage);
      cash.style.opacity = String(f.cash);
      pair.style.opacity = String(f.pair);
      test.style.opacity = String(f.controls);
      test.inert = f.controls < 1;
      if (f.advantage || f.cash) {
        const last = income(start, f.year, f.cutoff);
        lead.firstElementChild!.textContent = percent(last.lead);
        cash.firstElementChild!.textContent = money(last.gap);
      }
    }
  };
}
