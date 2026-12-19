import "./closer.css";
import { interval } from "./cancellation.ts";
import { areaClock, distanceBounds, type AreaSample } from "./closer-score.ts";
import { areaCopy, areaSteps } from "./essay-copy.ts";
import { rectanglePath } from "./essay-strips.ts";
import { drawMinute, timeAxis, type Scales } from "./minute-graph.ts";
import { setText } from "./plate.ts";
import { fixed, type Ink } from "./plot.ts";
import type { ReadingView } from "./reader.ts";

function drawBounds(ink: Ink, scales: Scales, sample: AreaSample) {
  const { frame, partition } = sample;
  if (!partition) return drawMinute(ink, scales, frame);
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

export function mountCloser(view: ReadingView) {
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
  back.textContent = "Back to the minute";
  back.hidden = true;
  picks.after(back);
  const guide = pin.querySelector<HTMLElement>(".rw-guide")!;
  const parentCopy = guide.querySelector<HTMLElement>(".rw-essay-prose")!;
  const answer = stage.querySelector<HTMLElement>(".rw-answer")!;
  const audible = pin.querySelector<HTMLElement>(".rw-audible")!;
  const detail = doc.createElement("div");
  detail.className = "rw-essay-prose";
  detail.hidden = true;
  guide.append(detail);
  const sentences = areaSteps.map(id => {
    const p = doc.createElement("p");
    p.textContent = areaCopy[id];
    p.setAttribute("aria-hidden", "true");
    detail.append(p);
    return { id, p };
  });
  let clock = areaClock(win.innerHeight);
  let active = false;
  let previous: AreaSample | undefined;
  function paint(resize: boolean, reduced: boolean) {
    if (resize) {
      clock = areaClock(win.innerHeight);
      article.style.setProperty("--area-travel", `${clock.length}px`);
      view.measureArea();
      pin.style.top = `${Math.max(8, Math.round((win.innerHeight - pin.offsetHeight) * .45))}px`;
      previous = undefined;
    }
    const sample = clock.sample(win.scrollY, reduced);
    const { id, p, frame, measure, partition } = sample;
    if (previous?.id === id && previous.p === p && previous.partition === partition) return;
    if (previous?.id !== id) {
      pin.dataset["areaStep"] = id;
      for (const sentence of sentences) {
        if (sentence.id === id) sentence.p.removeAttribute("aria-hidden");
        else sentence.p.setAttribute("aria-hidden", "true");
      }
    }
    pin.style.setProperty("--area-cancel", String(interval(p, .08, .72)));
    view.explainArea(frame, measure, (ink, scales) => drawBounds(ink, scales, sample));
    const text = caption(sample);
    setText(answer, text);
    setText(audible, text);
    previous = sample;
  }
  return {
    active: () => active,
    paint,
    open(reduced: boolean) {
      active = true;
      inquiry.dismiss();
      article.setAttribute("data-area-study", "");
      picks.hidden = parentCopy.hidden = true;
      back.hidden = detail.hidden = false;
      win.scrollTo(0, 0);
      paint(true, reduced);
      back.focus({ preventScroll: true });
    },
    close() {
      active = false;
      article.removeAttribute("data-area-study");
      article.style.removeProperty("--area-travel");
      delete pin.dataset["areaStep"];
      pin.style.removeProperty("--area-cancel");
      picks.hidden = parentCopy.hidden = false;
      back.hidden = detail.hidden = true;
      previous = undefined;
    }
  };
}
