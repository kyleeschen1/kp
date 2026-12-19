import { leveledSpeed, runDistance, runDuration, runSpeed, type RunStrip } from "../ftc-running-watch.ts";
import { interval } from "./cancellation.ts";
import { type OneEdge } from "./one-edge.ts";
import { plot, seconds, type Ink, type Plot } from "./plot.ts";
import { interpolate, score, type WatchFrame } from "./score.ts";

export function traceBox(w: number, h: number, meter: number) {
  const left = 47;
  return { w, h, meter, left, width: w - left - 25 };
}
export type TraceBox = ReturnType<typeof traceBox>;

function trace(ink: Ink, g: Plot, key: string, strip: RunStrip, level: number, base: number) {
  const { start, end } = strip;
  const profile = (t: number) => leveledSpeed(strip, t, level);
  ink.path(`${key}-strip`, "fill entering", g.area(start, end, profile, base));
  for (const [side, t] of [["from", start], ["to", end]] as const)
    ink.line(`${key}-${side}`, "entering", g.x(t), g.y(base), g.x(t), g.y(profile(t)));
  ink.path(`${key}-profile`, "trace mean", g.quadratic(start, end, profile));
}

/** Keep a complete, zero-based view above the close-up. In particular the
 * base of the enlarged drawing is never used as the distance baseline. */
export function overview(ink: Ink, box: TraceBox, edge: OneEdge) {
  const { sample, leveling, enlargement } = edge;
  if (sample?.kind !== "finite") return;
  const { strip } = sample;
  const g = plot("whole-strip", box.w * .47 - 8, box.meter - 20, [0, runDuration], [0, 5], 4, 9);
  ink.line("overview-base", "grid", g.x(0), g.y(0), g.x(runDuration), g.y(0));
  ink.path("overview-run", "trace context", g.quadratic(0, runDuration, runSpeed));
  ink.line("earlier", "guide", g.x(edge.x - score.width), g.y(0), g.x(edge.x - score.width), g.y(runSpeed(edge.x - score.width)));
  trace(ink, g, "whole", strip, leveling, 0);
  const extent = Math.max((g.x(strip.end) - g.x(strip.start)), 0);
  const y = g.y(strip.upperHeight);
  const x = g.x(strip.start);
  ink.path("region", "frame", `M${x - 4} ${y - 4} h${extent + 8} v12 h-${extent + 8} Z`, enlargement);
}

function tickRange(ink: Ink, g: Plot, key: string, values: number[], unit: string) {
  const { x, y } = g;
  const [a, b] = g.graph.xDomain;
  ink.tick(`${key}-unit`, x(a) - 11, y(g.graph.yDomain[1]) - 7, unit, "", "end");
  for (const [i, v] of values.entries()) {
    ink.line(`${key}-g${i}`, "grid", x(a), y(v), x(b), y(v));
    ink.tick(`${key}-y${i}`, x(a) - 11, y(v) + 4, seconds(v), "", "end");
  }
}

export function drawStrip(ink: Ink, box: TraceBox, frame: WatchFrame, edge: OneEdge) {
  const { x, sample, cursor, leveling, enlargement, dual } = edge;
  const { h, width, meter, left } = box;
  const lens = interval(enlargement, 0, 1);
  const zoom = (a: number, b: number) => interpolate(a, b, 1 - (1 - lens) ** 3);
  const start = zoom(0, x - 1), end = zoom(runDuration, x + score.close + 1);
  const base = zoom(0, 3.26), top = zoom(5, 3.93);
  // Keep the same time positions while the strip moves up to make room
  // for the corresponding distance graph. The axes keep their own units.
  const lift = interval(edge.lift, 0, 1);
  const hTop = interpolate(h - meter, h * .46, lift);
  const g = plot("detail", width, hTop - 50, [start, end], [base, top], left, meter * (1 - lift) + 20);
  const past = x - score.width;
  tickRange(ink, g, "speed", lens === 0 ? [0, 2, 4] :
    [zoom(0, 3.4), zoom(2, 3.6), zoom(4, 3.8)], "m/s");
  if (start < past) {
    ink.line("memory", "guide", g.x(past), g.y(runSpeed(past)), g.x(past), g.y(base));
    ink.tick("past-time", g.x(past), g.y(base) + 20, seconds(past));
  }
  if (enlargement < 1) ink.path("history", "fill overlap", g.area(start, cursor, runSpeed, base),
    frame.id === "total" ? 1 : (1 - lens) * (frame.id === "increment" ? 1 - .82 * frame.p : .18));
  ink.path("original", `trace${leveling > 0 ? " reference" : ""}`, g.quadratic(start, end, runSpeed));
  const y0 = g.y(base);
  ink.line("base", "base", g.x(start), y0, g.x(end), y0);
  if (enlargement > 0) ink.path("break", "base", `M${left - 5} ${y0 + 3} l4 -6 m1 6 l4 -6`);
  ink.tick("time-unit", g.x(end) + 13, y0 + 20, "s");
  ink.tick("x", g.x(x), y0 + 20, seconds(x), "axis-time");
  if (frame.id === "total") {
    ink.line("counted", "entering edge", g.x(cursor), g.y(runSpeed(cursor)), g.x(cursor), y0);
    ink.dot("current", "entering", g.x(cursor), g.y(runSpeed(cursor)));
    if (cursor > 4) ink.tick("cursor", g.x(cursor), g.y(runSpeed(cursor)) - 12, `${seconds(cursor)} s`, "entering result");
  }
  if (sample?.kind === "finite") {
    const { strip } = sample;
    trace(ink, g, "detail", strip, leveling, base);
    if (dual) {
      const { lowerHeight, upperHeight } = strip;
      ink.path("bounds", "fill mean bounds", g.area(start, end, () => upperHeight, lowerHeight));
      for (const [id, v] of [["low", lowerHeight], ["high", upperHeight]] as const)
        ink.line(id, "guide mean", g.x(start), g.y(v), g.x(end), g.y(v));
    }
    if (enlargement === 1 && !dual) {
      const right = g.x(strip.end);
      ink.tick("x-h", right, y0 + 20, seconds(strip.end), "axis-time");
      ink.path("width", "dimension", `M${g.x(x) + 20} ${y0 + 15} H${right - 20} m-4 -3 l4 3 -4 3`);
    }
    if (leveling === 1) ink.dot("height", "mean", g.x((strip.start + strip.end) / 2), g.y(strip.mean));
  }
  ink.dot("at-x", "entering", g.x(x), g.y(edge.speed));
  if (dual && sample) drawDistance(ink, box, edge, sample, edge.secant);
}

function drawDistance(ink: Ink, box: TraceBox, edge: OneEdge, sample: NonNullable<OneEdge["sample"]>, p: number) {
  const { x, distance } = edge;
  const a = x - 1, b = x + score.close + 1;
  const g = plot("total", box.width, box.h * .54 - 53, [a, b],
    [runDistance(a) - 1, runDistance(b) + 1], box.left, box.h * .46 + 24);
  tickRange(ink, g, "total", [230, 240, 250], "m");
  // This primitive is cubic. Endpoint slopes determine its exact Bézier.
  const span = (b - a) / 3;
  const left = runDistance(a), right = runDistance(b);
  ink.path("distance", "trace reference", `M${g.at(a, left)} C${g.at(a + span, left + runSpeed(a) * span)}
    ${g.at(b - span, right - runSpeed(b) * span)} ${g.at(b, right)}`);
  const y = g.y(g.graph.yDomain[0]) + 21;
  ink.tick("at-start", g.x(x), y, seconds(x), "axis-time");
  ink.tick("total-time-unit", g.x(b) + 13, y, "s");
  if (sample.kind === "finite") {
    const t = sample.strip.end;
    ink.path("rise-run", "guide rise", `M${g.at(x, distance)} H${g.x(t)} V${g.y(sample.nextValue)}`);
    ink.dot("second-total", "mean", g.x(t), g.y(sample.nextValue), 4);
    if (g.x(t) - g.x(x) > 42) ink.tick("at-end", g.x(t), y, seconds(t), "axis-time");
  }
  const y2 = (time: number) => distance + sample.slope * (time - x);
  const u = interpolate(x, a, p), v = interpolate(x, b, p);
  ink.line("slope", `trace line-of-slope ${sample.kind === "finite" ? "mean" : "entering"}`, g.x(u), g.y(y2(u)), g.x(v), g.y(y2(v)));
  ink.dot("first-total", "entering", g.x(x), g.y(distance), 4);
}
