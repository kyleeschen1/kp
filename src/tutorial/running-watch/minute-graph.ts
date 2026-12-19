import { interval } from "./cancellation.ts";
import { rectanglePath, rectangles } from "./essay-strips.ts";
import { readingAt, runDuration, runSpeed, runStrip, type RunReading } from "../ftc-running-watch.ts";
import { interpolate, rateAt, score, type WatchFrame } from "./score.ts";
import { fixed, pairDigits, plot, seconds, type Ink, type Plot } from "./plot.ts";

export function watchScales(w: number, h: number) {
  const size = [w - 54, h - 62] as const;
  const curve = plot("speed", ...size, [0, runDuration], [0, 5], 28, 32);
  const opening = plot("readings", w - 100, h - 48, [score.width, score.time], [2.95, 3.5], 48, 20);
  const steady = plot("steady", w - 64, h - 62, [0, 3], [0, 4], 34, 32);
  return { w, h, curve, opening, steady };
}
export type Scales = ReturnType<typeof watchScales>;

function grid(ink: Ink, graph: Plot, ticks: number[]) {
  const { x, y } = graph;
  const [a, b] = graph.graph.xDomain;
  for (const value of ticks) {
    ink.line(`grid-${value}`, "grid", x(a), y(value), x(b), y(value));
    ink.tick(`v-${value}`, x(a) - 9, y(value) + 4, String(value), "", "end");
  }
  ink.tick("speed-unit", x(a) - 6, y(graph.graph.yDomain[1]) - 13, "m/s", "", "end");
  ink.tick("time-unit", x(b) + 14, y(0) + 20, "s");
}

function drawReadings(ink: Ink, g: Plot, reading: RunReading, average: number) {
  const { x, y, quadratic } = g;
  const [first, last] = g.graph.xDomain;
  const low = g.graph.yDomain[0];
  for (const v of [3, 3.2, 3.4]) {
    ink.line(`speeds-${v}`, "grid", x(first), y(v), x(last), y(v));
    ink.tick(`read-${v}`, x(first) - 12, y(v) + 4, v.toFixed(1), "", "end");
  }
  for (const t of [first, (first + last) / 2, last]) {
    ink.tick(`clock-${t}`, x(t), y(low) + 20, `${t} s`);
  }
  const mean = (t: number) => readingAt(t, reading.width).mean;
  for (const [role, value] of [["now", runSpeed], ["mean", mean]] as const) {
    const end = role === "mean" ? interpolate(first, reading.end, average) : reading.end;
    ink.path(`${role}-preview`, `${role} trace prospect`, quadratic(first, last, value));
    ink.path(`${role}-trace`, `${role} trace`, quadratic(first, end, value));
    ink.dot(role, role, x(end), y(value(end)), role === "now" ? 5 : 3.5);
  }
  const t = reading.end;
  ink.line("instant", "grid guide", x(t), y(3.5), x(t), y(low));
}

function drawRectangle(ink: Ink, g: Plot, p: number) {
  grid(ink, g, [0, 1, 2, 3]);
  const { x, y } = g;
  ink.path("steady", "fill entering", g.area(0, p * 2, () => 3));
  for (const t of [0, 1, 2, 3]) ink.tick(`steady-${t}`, x(t), y(0) + 20, String(t));
  for (const t of [0, 1, 2]) ink.line(`guide-${t}`, "guide", x(t), y(0), x(t), y(3));
  ink.line("steady-speed", "trace", x(0), y(3), x(2), y(3));
  ink.tick("steady-total", x(1), y(1.5) + 5, `${seconds(p * 6)} m`, "result");
}

export function timeAxis(ink: Ink, g: Plot, start: number, end: number) {
  grid(ink, g, [0, 2, 4]);
  const { x, y } = g;
  for (const [mark, t] of [["left-time", start], ["right-time", end]] as const) {
    ink.tick(mark, x(t), y(0) + 20, seconds(t), "axis-time");
  }
  ink.path("speed", "trace", g.quadratic(0, runDuration, runSpeed));
}

export function edge(ink: Ink, g: Plot, id: "left-edge" | "right-edge", t: number,
  color: string, showValue: boolean, focus = true, digits = 2) {
  const { x, y } = g;
  const v = runSpeed(t);
  const style = `${color}${focus ? "" : " context"}`;
  ink.line(id, `edge ${style}`, x(t), y(v), x(t), y(0));
  ink.dot(`${id}-dot`, style, x(t), y(v));
  if (showValue) ink.tick(`${id}-value`, x(t), y(v) - 13, v.toFixed(digits), `result ${style}`);
}

export type MinuteView = "recall" | "rectangles" | undefined;

export function drawMinute(ink: Ink, scales: Scales, frame: WatchFrame, average = 1, view?: MinuteView) {
  const { reading, comparison, id, p, refs } = frame;
  if (id === "opening" || id === "puzzle" || view === "recall") return drawReadings(ink, scales.opening, reading, average);
  if (id === "rectangle") return drawRectangle(ink, scales.steady, p);
  const g = scales.curve;
  if (frame.illustration) {
    const { start, end } = frame.illustration;
    timeAxis(ink, g, start, end);
    ink.path("overlap", "fill neutral", g.area(start, end, runSpeed));
    for (const [name, t] of [["left-edge", start], ["right-edge", end]] as const)
      edge(ink, g, name, t, "neutral", false);
    for (let t = 10; t <= runDuration; t += 10) {
      if (Math.abs(g.x(t) - g.x(start)) > 27 && Math.abs(g.x(t) - g.x(end)) > 23)
        ink.tick(`setting-${t}`, g.x(t), g.y(0) + 20, String(t));
    }
    return;
  }
  const { start, end } = reading;
  const two = ["return", "endpoints", "minus", "predict", "turn", "rise", "setting", "explain"].includes(id);
  const h = id === "minute" || two ? 0 : comparison.h;
  const shift = id === "in" ? p * h : h;
  const removed = id === "in" ? 0 : id === "out" ? p * h : h;
  const commonOpacity = id === "cancel" ? interpolate(1, 0.16, interval(p, .55, .92))
    : id === "ten" || id === "five" ? 0.16 : 1;
  timeAxis(ink, g, start, end);
  ink.path("overlap", "fill overlap", g.area(start + removed,
    id === "minute" ? interpolate(start, end, p) : end, runSpeed), commonOpacity);
  if (id === "minute" && view === "rectangles" && p < 1) {
    const until = interpolate(start, end, p);
    const { cells } = rectangles(reading, 30);
    const outlines = cells.filter(cell => cell.start < until).map(cell =>
      rectanglePath(g, cell.start, Math.min(until, cell.end), cell.sample));
    if (outlines.length) ink.path("estimates", "estimate", outlines.join(" "), 1 - interval(p, .82, 1));
  }
  if (shift > 0) ink.path("entering", "fill entering", g.area(end, end + shift, runSpeed));
  if (removed > 0) ink.path("leaving", "fill leaving", g.area(start, start + removed, runSpeed));
  const labeled = two && id !== "return" && id !== "endpoints";
  const rates = id === "minus" ? rateAt(p) : undefined;
  const digits = pairDigits(reading.now, reading.earlier);
  const focusLeft = refs.includes("left-edge") || refs.includes("leaving");
  const focusRight = refs.includes("right-edge") || refs.includes("entering");
  edge(ink, g, "left-edge", start, id === "in" || id === "minute" ? "neutral" : "leaving",
    labeled && (rates?.then ?? true), !focusRight || focusLeft, digits);
  edge(ink, g, "right-edge", end, "entering", labeled && (rates?.now ?? true), !focusLeft || focusRight, digits);
  if (id === "in" || id === "out") {
    for (const [role, a, b, name] of [["entering", end, shift, "in"], ["leaving", start, removed, "out"]] as const) {
      if (!b) continue;
      const dx = g.x(a + b / 2), roof = g.y(runSpeed(a + b / 2));
      ink.line(`link-${name}`, role, dx, roof - 24, dx, roof - 6);
      ink.tick(`annotation-${name}`, dx, roof - 29, `${fixed(runStrip(a, b).area)} m`, `${role} result`);
    }
  }
  if (two && (id === "turn" || id === "rise")) {
    ink.line("comparison", "grid guide", g.x(start), g.y(reading.earlier), g.x(end), g.y(reading.earlier));
  }
}

// The graph labels and native source pose share the same measured plot.
export function placeOrigins(root: HTMLElement, g: Plot) {
  const { time, width, short } = score;
  for (const [id, t] of [["out", time - width + short / 2], ["in", time + short / 2],
    ["common", time - width / 2]] as const) {
    root.style.setProperty(`--${id}-x`, `${g.x(t)}px`);
    root.style.setProperty(`--${id}-y`, `${g.y(id === "common" ? runSpeed(t) / 2 : runSpeed(t)) - (id === "common" ? 0 : 23)}px`);
  }
}
