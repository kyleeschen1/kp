import "./closer.css";
import { interval } from "./cancellation.ts";
import { areaClock, distanceBounds, type AreaSample, type Study } from "./closer-score.ts";
import { areaCopy, areaSteps, unitCopy, unitQuestion, unitSteps } from "./essay-copy.ts";
import type { EssayReading } from "./navigation.ts";
import { rectanglePath } from "./essay-strips.ts";
import { drawMinute, timeAxis, type Scales } from "./minute-graph.ts";
import { setText } from "./plate.ts";
import { fixed, type Ink } from "./plot.ts";
import type { ReadingView } from "./reader.ts";
import { cardLift } from "./card-lift.ts";

function drawStudy(ink: Ink, scales: Scales, sample: AreaSample) {
  const { frame, partition } = sample;
  if (!partition) {
    drawMinute(ink, scales, frame);
    if (sample.id === "distance") {
      const { x, y } = scales.steady;
      for (const second of [0, 1])
        ink.tick(`trip-${second}`, x(second + .5), y(1.5) + 5, "3 m", "result");
    }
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

export function mountCloser(view: ReadingView, reading: EssayReading, signal: AbortSignal) {
  const { pin, stage, inquiry } = view;
  const doc = pin.ownerDocument, win = doc.defaultView!;
  const article = pin.closest<HTMLElement>(".rw-article")!;
  const picks = pin.querySelector<HTMLElement>(".rw-picks")!;
  const why = doc.createElement("button");
  why.type = "button";
  why.setAttribute("data-why-area", "");
  why.textContent = "Why area?";
  picks.prepend(why);
  const back = doc.createElement("button");
  back.type = "button";
  back.setAttribute("data-area-back", "");
  back.setAttribute("data-study-return", "");
  back.hidden = true;
  const stack = reading === "essay";
  const group = pin.querySelector<HTMLElement>(".rw-group")!;
  if (stack) group.before(back);
  else picks.after(back);
  const seconds = doc.createElement("button");
  seconds.type = "button";
  seconds.setAttribute("data-why-seconds", "");
  seconds.textContent = unitQuestion;
  seconds.hidden = true;
  const close = doc.createElement("button");
  close.type = "button";
  close.setAttribute("data-study-return", "");
  close.className = "rw-card-close";
  close.textContent = "×";
  close.hidden = true;
  const resume = doc.createElement("button");
  resume.type = "button";
  resume.setAttribute("data-study-return", "");
  resume.hidden = true;
  if (stack) {
    group.prepend(close);
    picks.after(seconds, resume);
  }
  const guide = pin.querySelector<HTMLElement>(".rw-guide")!;
  const parentCopy = guide.querySelector<HTMLElement>(".rw-essay-prose")!;
  const answer = stage.querySelector<HTMLElement>(".rw-answer")!;
  const audible = pin.querySelector<HTMLElement>(".rw-audible")!;
  const detail = doc.createElement("div");
  detail.className = "rw-essay-prose";
  detail.hidden = true;
  guide.append(detail);
  function copyFor(study: Study) {
    const lines = study === "area" ? areaSteps.map(id => ({ id, text: areaCopy[id] }))
      : unitSteps.map(id => ({ id, text: unitCopy[id] }));
    return lines.map(({ id, text }) => {
      const p = doc.createElement("p");
      p.textContent = text;
      p.setAttribute("aria-hidden", "true");
      return { study, id, p };
    });
  }
  // Both readings share one grid cell. Let the browser reserve the tallest
  // paragraph at this width, including when fonts or line breaks change.
  const sentences = stack ? [...copyFor("area"), ...copyFor("seconds")] : copyFor("area");
  detail.append(...sentences.map(line => line.p));
  let clock = areaClock(win.innerHeight);
  let study: Study | undefined;
  let previous: AreaSample | undefined;
  let paintedPosition = 0;
  function paint(resize: boolean, reduced: boolean, entry?: { product?: unknown }) {
    if (resize) {
      clock = areaClock(win.innerHeight, study);
      article.style.setProperty("--area-travel", `${clock.length}px`);
      // Restore travel before scrolling from a shorter card into a longer one.
      if (entry) win.scrollTo(0, entry.product === undefined ? 0 : clock.restoreProduct(entry.product));
      view.measureArea();
      // Center the active paper, leaving room for the exposed edge on short screens.
      const top = stack ? (win.innerHeight - group.offsetHeight) / 2 - group.offsetTop
        : (win.innerHeight - pin.offsetHeight) * .45;
      pin.style.top = `${Math.max(8, Math.round(top))}px`;
      previous = undefined;
    }
    paintedPosition = win.scrollY;
    const sample = clock.sample(paintedPosition, reduced);
    const { id, p, frame, measure, partition } = sample;
    if (previous?.id === id && previous.p === p && previous.partition === partition) return;
    if (previous?.id !== id) {
      pin.dataset["areaStep"] = id;
      const offer = stack && study === "area" && (id === "product" || id === "units");
      const done = stack && (id === "finish" || id === "distance");
      if ((!offer && doc.activeElement === seconds) || (!done && doc.activeElement === resume))
        back.focus({ preventScroll: true });
      seconds.hidden = !offer;
      resume.hidden = !done;
      for (const sentence of sentences) {
        if (sentence.study === study && sentence.id === id) sentence.p.removeAttribute("aria-hidden");
        else sentence.p.setAttribute("aria-hidden", "true");
      }
    }
    pin.style.setProperty("--area-cancel", String(interval(p, .08, .72)));
    view.explainArea(frame, measure, (ink, scales) => drawStudy(ink, scales, sample));
    const text = caption(sample);
    setText(answer, text);
    setText(audible, text);
    previous = sample;
  }
  return {
    lift: stack ? cardLift(pin, signal) : undefined,
    active: () => study !== undefined,
    productPlace: () => stack && study === "area" ? clock.productPlace(paintedPosition) : undefined,
    paint,
    open(reduced: boolean, level: Study = "area", product?: unknown) {
      study = level;
      inquiry.dismiss();
      article.dataset["areaStudy"] = study;
      if (stack) pin.dataset["card"] = study;
      const nested = study === "seconds";
      const label = nested ? "Back to the product" : "Back to the minute";
      const question = nested ? "Why does area give distance?" : "Why is my average falling?";
      back.textContent = stack ? "← " + question : label;
      back.setAttribute("aria-label", stack ? label + ". " + question : label);
      close.hidden = !stack;
      close.setAttribute("aria-label", nested ? "Close and return to the rectangle" : "Close and return to the minute");
      resume.textContent = nested ? "↖ Return to the rectangle" : "↖ Return to the minute";
      picks.hidden = parentCopy.hidden = true;
      back.hidden = detail.hidden = false;
      seconds.hidden = true;
      paint(true, reduced, { product });
      (product === undefined ? back : seconds).focus({ preventScroll: true });
    },
    close() {
      study = undefined;
      article.removeAttribute("data-area-study");
      delete pin.dataset["card"];
      article.style.removeProperty("--area-travel");
      delete pin.dataset["areaStep"];
      pin.style.removeProperty("--area-cancel");
      picks.hidden = parentCopy.hidden = false;
      close.hidden = resume.hidden = seconds.hidden = back.hidden = detail.hidden = true;
      previous = undefined;
    }
  };
}
