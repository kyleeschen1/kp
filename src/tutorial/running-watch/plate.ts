import { renderKpFocusDeckAnnotation } from "../focus-deck-annotation.ts";
import { mountStripGraph } from "./strip-plate.ts";
import { RunningWatchGap, runSpeed } from "../ftc-running-watch.ts";
import { amount, fixed, plot, seconds, watchInk } from "./plot.ts";
import { drawMinute, placeOrigins, watchScales } from "./minute-graph.ts";
import { mountWatchNotation } from "./native.ts";
import { score, type Passage, type WatchFrame } from "./score.ts";

const metric = (name: string) => `<div class="rw-metric" data-metric="${name}">
  ${renderKpFocusDeckAnnotation({ entityId: name, text: name, role: "meta" })}
  <span class="rw-digit"></span><span class="rw-unit"></span>
</div>`;

export function setText(node: Element, value: string) {
  if (node.textContent !== value) node.textContent = value;
}

function readout(root: HTMLElement) {
  const [label, digit, unit] = [...root.children];
  return (title: string, value: string, units: string, role = "") => {
    setText(label!, title);
    setText(digit!, value);
    setText(unit!, units);
    if (root.dataset["tone"] !== role) root.dataset["tone"] = role;
  };
}

function watchMeter(root: HTMLElement) {
  const a = readout(root.querySelector('[data-metric="first"]')!);
  const b = readout(root.querySelector('[data-metric="second"]')!);
  const middle = root.querySelector<HTMLElement>(".rw-clock")!;
  const tick = (value: string) => setText(middle, value);
  const graph = root.querySelector<SVGSVGElement>(".rw-mini")!;
  const ink = watchInk(graph);
  return { a, b, tick, paint(frame: WatchFrame, enlarged: boolean) {
    const { id, reading: r, comparison: c, p } = frame;
    const comparing = id === "ten" || id === "five";
    root.dataset["compare"] = String(comparing);
    if (frame.illustration) {
      a("Time now", String(r.end), "s");
      tick("");
      b("Other watch", String(score.transfer.width), "s");
    } else if (comparing) {
      a("Out", fixed(c.outgoing.area), "m", "leaving");
      b("In", fixed(c.incoming.area), "m", "entering");
      tick(`${Number(c.h.toFixed(2))} s`);
      ink.start();
      for (const [name, x, interval] of [["leaving", 2, c.outgoing], ["entering", 82, c.incoming]] as const) {
        const g = plot(name, 66, 48, [interval.start, interval.start + (enlarged ? score.short : score.long)], [0, 4.5], x, 3);
        ink.path(name, `fill ${name}`, g.area(interval.start, interval.end, runSpeed));
        ink.path(`${name}-roof`, `trace ${name}`, g.quadratic(interval.start, interval.end, runSpeed));
        ink.line(`${name}-base`, "base", x, 51, x + 66, 51);
      }
      ink.finish();
    } else if (id === "rectangle") {
      a("Steady speed", "3", "m/s", "entering");
      tick("×");
      b("Time", seconds(2 * p), "s");
    } else if (["shared", "collect", "subtract", "cancel"].includes(id)) {
      a("New minute", `${c.next.start}–${c.next.end}`, "s", "entering");
      tick("−");
      b("Old minute", `${r.start}–${r.end}`, "s", "leaving");
    } else {
      a("Speed now", fixed(r.now), "m/s ↑", "entering");
      tick(`${seconds(r.end)} s`);
      b(`${r.width} s average`, fixed(r.mean), `m/s ${r.trend === "falling" ? "↓" : r.trend === "rising" ? "↑" : "→"}`, "mean");
    }
  } };
}

function result({ id, comparison: c, reading: r, illustration, p }: WatchFrame) {
  switch (id) {
    case "opening":
    case "puzzle": return r.end < 65 ? "Your speed is climbing." : r.end === 65
      ? "Both readings match. The average is still falling." : "Your speed is above the average. The average is still falling.";
    case "rectangle": return `3 m/s × ${seconds(2 * p)} s = ${seconds(6 * p)} m`;
    case "minute": return p < 1 ? "Each extra second adds a little more distance."
      : `${fixed(r.distance)} m ÷ ${r.width} s ≈ ${fixed(r.mean)} m/s`;
    case "in": return p === 1 ? `${fixed(c.incoming.area)} metres enter the minute.` : "The strip grows as you run.";
    case "out": return p === 1 ? `${fixed(c.incoming.area)} m in − ${fixed(c.outgoing.area)} m out = ${amount(c.change)} m`
      : "A minute ago, you were running faster.";
    case "shared": return "Both minutes include seconds 11 to 70.";
    case "collect": return "Change in distance = new distance − old distance";
    case "subtract": return "The old minute contains two positive distances.";
    case "cancel": return `The watch counts ${fixed(-c.change)} m less. You’re still moving forward.`;
    case "ten": case "five": return c.change === 0
      ? `Same average at ${r.end} and ${c.next.end} s. Both read ${fixed(r.mean)} m/s.`
      : `${fixed(r.mean)} → ${fixed(c.next.mean)} m/s over ${seconds(c.h)} s`;
    case "teacher": return "Which two times would you compare?";
    case "setting": case "explain":
      return illustration ? "Two fixed settings. Time is standing still." :
        `${fixed(r.now)} m/s in, ${fixed(r.earlier)} m/s out. The average ${r.trend === "rising" ? "rises" : "falls"}.`;
    case "return": return "The whole shaded minute moves with you.";
    case "endpoints": return "Distance up to now − distance up to one minute ago";
    case "minus": case "predict": case "turn": case "rise":
      return r.trend === "level" ? "Equal speeds. The average is level."
        : `${fixed(r.now)} − ${fixed(r.earlier)} ≈ ${amount(r.distanceRate)} m/s`;
    default: throw new RunningWatchGap("invalid-score", `Missing watch reading at ${id}.`);
  }
}

export function mountPlate(root: HTMLElement, passage: Passage) {
  root.innerHTML = `<div class="rw-meter kp-annotation-plane">${metric("first")}
    <div class="rw-time"><svg class="rw-mini" viewBox="0 0 150 54"></svg><span class="rw-clock"></span></div>
    ${metric("second")}</div>
    <div class="rw-canvas"><svg class="rw-plot"></svg><div class="rw-notation"></div>
    <div class="rw-answer"></div></div>`;
  root.dataset["case"] = passage.id;
  const header = watchMeter(root.querySelector(".rw-meter")!);
  const graph = root.querySelector<SVGSVGElement>(".rw-plot")!;
  const surface = root.querySelector<HTMLElement>(".rw-notation")!;
  const answer = root.querySelector<HTMLElement>(".rw-answer")!;
  const ink = watchInk(graph);
  const single = passage.id === "one" ? mountStripGraph(root, graph, ink) : undefined;
  const notation = mountWatchNotation(surface, single ? ["add", "divide", "write", "approach", "recover"] : passage.id === "watch" ?
    ["gather", "distribute", "cancel", "rates"] : ["bounds", "rates", "transfer", "cancel"]);
  let scales: ReturnType<typeof watchScales>;
  return {
    fonts: notation.fonts,
    measure() {
      const { width, height } = graph.getBoundingClientRect();
      scales = watchScales(width, height);
      if (single) single.measure();
      else placeOrigins(surface, scales.curve);
      notation.invalidate();
    },
    paint(frame: WatchFrame, enlarged = false) {
      root.dataset["cue"] = frame.id;
      root.dataset["focus"] = frame.focus.join(" ");
      ink.start();
      if (single) setText(answer, single.paint(frame, header.a, header.b, header.tick));
      else {
        header.paint(frame, enlarged);
        drawMinute(ink, scales, frame);
        setText(answer, enlarged ?
          `${amount(frame.comparison.change)} m over ${Number(frame.comparison.h.toFixed(2))} s · ${amount(frame.comparison.quotient)} m/s`
          : result(frame));
      }
      ink.finish();
      notation.render(frame);
    },
    dispose: notation.dispose
  };
}
