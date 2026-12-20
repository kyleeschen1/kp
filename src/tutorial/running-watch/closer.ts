import "./closer.css";
import { interval } from "./cancellation.ts";
import { areaClock, distanceBounds, type AreaSample, type Study } from "./closer-score.ts";
import { areaCopy, areaSteps, unitCopy, unitSteps } from "./essay-copy.ts";
import type { EssayReading } from "./navigation.ts";
import { rectanglePath } from "./essay-strips.ts";
import { linkClaim } from "./essay.ts";
import { mountWatchNotation } from "./native.ts";
import { drawMinute, timeAxis, watchScales, type Scales } from "./minute-graph.ts";
import { setText } from "./plate.ts";
import { fixed, plot, watchInk, type Ink } from "./plot.ts";
import type { ReadingView } from "./reader.ts";
import { cardLift } from "./card-lift.ts";

function drawTrips(ink: Ink, { steady: g }: Scales, sample: AreaSample) {
  const { x, y } = g;
  ink.path("steady", "fill entering", g.area(0, 2, () => 3));
  ink.line("guide-1", "trip-divider", x(1), y(0), x(1), y(3));
  for (const second of [0, 1]) {
    const center = x(second + .5);
    if (sample.id === "product" && sample.p < .16) {
      // Clear the path before the moving factors cross the lower edge.
      const width = ink.tick(`duration-${second}`, center, y(0) + 20, "1 s");
      width.setAttribute("opacity", String(1 - interval(sample.p, 0, .16)));
    }
    if (sample.id === "distance")
      ink.tick(`trip-${second}`, center, y(1.5) + 5, "3 m", "result");
  }
}

function drawStudy(ink: Ink, scales: Scales, sample: AreaSample) {
  const { frame, partition } = sample;
  if (!partition) {
    drawMinute(ink, scales, frame);
    return;
  }
  const g = scales.curve;
  const { start, end } = frame.reading;
  timeAxis(ink, g, start, end);
  let low = "", band = "", divisions = "";
  for (const cell of partition.cells) {
    const { start: a, end: b, lowerHeight, upperHeight } = cell;
    low += rectanglePath(g, a, b, lowerHeight);
    band += `M${g.at(a, lowerHeight)} V${g.y(upperHeight)} H${g.x(b)} V${g.y(lowerHeight)} Z`;
    divisions += `M${g.at(a, 0)} V${g.y(upperHeight)} H${g.x(b)} V${g.y(0)}`;
  }
  ink.path("minimum-area", "fill range", low);
  ink.path("uncertainty", "fill band", band);
  ink.path("intervals", "partitions", divisions, Math.min(1, 8 / partition.cells.length));
}

function caption(sample: AreaSample) {
  if (sample.partition) return distanceBounds(sample.partition);
  if (sample.id === "finish") return `${fixed(sample.frame.reading.distance)} m in the last minute`;
  return "";
}

// Each opened sheet owns a small, independently suspendable projection.
// A hidden parent does not consume the foreground scroll or redraw its ink.
function mountSheet(pin: HTMLElement, level: Study, stack: boolean, back: HTMLButtonElement) {
  const doc = pin.ownerDocument;
  const group = doc.createElement("div");
  group.className = "rw-group";
  group.dataset["sheet"] = level;
  group.dataset["areaStep"] = level === "area" ? areaSteps[0] : unitSteps[0];
  group.innerHTML = `<div class="rw-prompts" aria-live="polite" aria-atomic="true">
      <div class="rw-guide rw-cue"><div class="rw-essay-prose"></div></div>
    </div>
    <div class="rw-stage" aria-hidden="true"><div class="rw-canvas">
      <svg class="rw-plot"></svg><div class="rw-notation"></div><div class="rw-answer"></div>
    </div></div><span class="rw-audible" role="status"></span>`;
  const nested = level === "seconds";
  const target = nested ? "the rectangle" : "the minute";
  const prose = group.querySelector<HTMLElement>(".rw-essay-prose")!;
  const lines = nested ? unitSteps.map(id => ({ id, text: unitCopy[id] }))
    : areaSteps.map(id => ({ id, text: areaCopy[id] }));
  const paragraphs = new Map(lines.map(({ id, text }) => {
    const p = doc.createElement("p");
    p.textContent = text;
    if (stack && !nested && (id === "product" || id === "units")) {
      const link = linkClaim(p, id);
      link.href = "#why-seconds";
    }
    p.setAttribute("aria-hidden", "true");
    prose.append(p);
    return [id, p];
  }));
  const resume = doc.createElement("button");
  resume.type = "button";
  resume.setAttribute("data-study-return", "");
  resume.className = "rw-resume";
  resume.textContent = "↖ Return to " + target;
  resume.hidden = true;
  if (stack) {
    const close = doc.createElement("button");
    close.type = "button";
    close.setAttribute("data-study-return", "");
    close.className = "rw-card-close";
    close.textContent = "×";
    close.setAttribute("aria-label", "Close and return to " + target);
    group.prepend(close);
    prose.after(resume);
  } else {
    const tools = doc.createElement("div");
    tools.className = "rw-tools";
    tools.append(back);
    group.append(tools);
  }
  pin.append(group);
  const graph = group.querySelector<SVGSVGElement>(".rw-plot")!;
  const ink = watchInk(graph);
  const surface = group.querySelector<HTMLElement>(".rw-notation")!;
  const notation = mountWatchNotation(surface, ["measure"]);
  const answer = group.querySelector<HTMLElement>(".rw-answer")!;
  const audible = group.querySelector<HTMLElement>(".rw-audible")!;
  let scales: Scales | undefined;
  let previous: AreaSample | undefined;
  let revision = -1;
  let position = 0;
  return {
    group, level, dispose: notation.dispose,
    position: () => position,
    paint(sample: AreaSample, y: number, measure: boolean) {
      position = y;
      if (measure || !scales || revision !== notation.fonts.revision) {
        const { width, height } = graph.getBoundingClientRect();
        if (!scales || scales.w !== width || scales.h !== height || revision !== notation.fonts.revision) {
          scales = watchScales(width, height);
          if (nested) {
            // Keep each second as wide as in the parent. Center just
            // those two seconds and use the same scale for the symbols.
            const span = scales.steady.x(2) - scales.steady.x(0);
            scales.steady = plot("two-seconds", span, height - 62, [0, 2], [0, 4], (width - span) / 2, 32);
          }
          const g = scales.steady;
          surface.style.setProperty("--pace-x", `${g.x(.5)}px`);
          surface.style.setProperty("--pace-y", `${g.y(1.5)}px`);
          surface.style.setProperty("--elapsed-x", `${g.x(1)}px`);
          surface.style.setProperty("--elapsed-y", `${g.y(3) - 22}px`);
          notation.invalidate();
          revision = notation.fonts.revision;
          previous = undefined;
        }
      }
      const { id, p, frame, partition } = sample;
      if (previous?.id === id && previous.p === p && previous.partition === partition && previous.lift === sample.lift) return;
      if (previous?.id !== id) {
        group.dataset["areaStep"] = id;
        if (prose.contains(doc.activeElement) || doc.activeElement === resume)
          back.focus({ preventScroll: true });
        for (const [key, paragraph] of paragraphs) {
          if (key === id) paragraph.removeAttribute("aria-hidden");
          else paragraph.setAttribute("aria-hidden", "true");
        }
        resume.hidden = id !== "finish" && id !== "distance";
      }
      group.style.setProperty("--area-cancel", String(sample.cancel));
      if (nested) group.style.setProperty("--units-focus", String(sample.lift));
      ink.start();
      if (nested) drawTrips(ink, scales, sample);
      else drawStudy(ink, scales, sample);
      ink.finish();
      notation.render(frame, sample.measure);
      const text = caption(sample);
      setText(answer, text);
      setText(audible, text);
      previous = sample;
    }
  };
}

export function mountCloser(view: ReadingView, reading: EssayReading, signal: AbortSignal) {
  const { pin, inquiry } = view;
  const doc = pin.ownerDocument, win = doc.defaultView!;
  const article = pin.closest<HTMLElement>(".rw-article")!;
  const main = pin.querySelector<HTMLElement>(".rw-group")!;
  main.dataset["sheet"] = "minute";
  const stack = reading === "essay";
  if (!stack) {
    const why = doc.createElement("button");
    why.type = "button";
    why.setAttribute("data-why-area", "");
    why.textContent = "Why area?";
    main.querySelector(".rw-picks")!.prepend(why);
  }
  const back = doc.createElement("button");
  back.type = "button";
  back.setAttribute("data-area-back", "");
  back.setAttribute("data-study-return", "");
  back.hidden = true;
  if (stack) main.before(back);
  type Sheet = ReturnType<typeof mountSheet>;
  const sheets = new Map<Study, Sheet>();
  function sheet(level: Study) {
    let card = sheets.get(level);
    if (!card) {
      card = mountSheet(pin, level, stack, back);
      sheets.set(level, card);
    }
    return card;
  }
  signal.addEventListener("abort", () => {
    for (const card of sheets.values()) card.dispose();
  }, { once: true });
  let current: Sheet | undefined;
  let clock = areaClock(win.innerHeight);
  function paint(resize: boolean, reduced: boolean, entry?: { product?: unknown }) {
    if (!current) return;
    if (resize) {
      clock = areaClock(win.innerHeight, current.level);
      article.style.setProperty("--area-travel", `${clock.length}px`);
      if (entry) win.scrollTo(0, entry.product === undefined ? 0 : clock.restoreProduct(entry.product));
      const group = current.group;
      const top = stack ? (win.innerHeight - group.offsetHeight) / 2 - group.offsetTop
        : (win.innerHeight - pin.offsetHeight) * .45;
      pin.style.top = `${Math.max(8, Math.round(top))}px`;
    }
    const sample = clock.sample(win.scrollY, reduced);
    if (pin.dataset["areaStep"] !== sample.id) pin.dataset["areaStep"] = sample.id;
    current.paint(sample, win.scrollY, resize);
  }
  function select(active?: Sheet) {
    current = active;
    main.inert = !!active;
    main.hidden = !stack && !!active;
    for (const card of sheets.values()) {
      card.group.hidden = !active || (card.level === "seconds" && active !== card);
      card.group.inert = active !== card;
    }
    back.hidden = !active;
  }
  return {
    lift: stack ? cardLift(pin, signal) : undefined,
    active: () => !!current,
    productPlace: () => current && clock.productPlace(current.position()),
    paint,
    open(reduced: boolean, level: Study = "area", product?: unknown) {
      inquiry.dismiss();
      article.dataset["areaStudy"] = level;
      pin.dataset["card"] = level;
      const nested = level === "seconds";
      const label = nested ? "Back to the product" : "Back to the minute";
      const question = nested ? "Why does area give distance?" : "Why is my average falling?";
      back.textContent = stack ? "← " + question : label;
      back.setAttribute("aria-label", stack ? label + ". " + question : label);
      const needsParent = nested && !sheets.has("area");
      const area = sheet("area");
      select(nested ? sheet("seconds") : area);
      // A fresh deep link has no painted parent yet. Give it the same
      // units moment as its synthetic history entry.
      if (needsParent) {
        const parent = areaClock(win.innerHeight);
        const y = parent.restoreProduct({ step: "units", offset: 0 });
        area.paint(parent.sample(y, reduced), y, true);
      }
      paint(true, reduced, { product });
      const origin = area.group.querySelector<HTMLElement>("p:not([aria-hidden]) [data-why-seconds]");
      (product !== undefined && origin ? origin : back).focus({ preventScroll: true });
    },
    close() {
      select();
      article.removeAttribute("data-area-study");
      delete pin.dataset["card"];
      article.style.removeProperty("--area-travel");
      delete pin.dataset["areaStep"];
    }
  };
}
