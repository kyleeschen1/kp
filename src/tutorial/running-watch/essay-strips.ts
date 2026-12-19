import { runSpeed, runStrip, RunningWatchGap, type RunReading } from "../ftc-running-watch.ts";
import type { Plot } from "./plot.ts";

// Each short time interval has three witnesses: a low estimate, a
// midpoint sample, and a high estimate. The watch always uses the integral.
export function rectangles(r: RunReading, count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 256)
    throw new RunningWatchGap("invalid-interval", "Choose a finite partition of the watch minute.");
  const width = r.width / count;
  let low = 0, high = 0;
  const cells = Array.from({ length: count }, (_, i) => {
    const strip = runStrip(r.start + i * width, width);
    low += strip.lowerAreaBound;
    high += strip.upperAreaBound;
    return { ...strip, sample: runSpeed(strip.start + width / 2) };
  });
  return { cells, low, high, width };
}

export function rectanglePath(g: Plot, start: number, end: number, height: number) {
  return `M${g.at(start, 0)} V${g.y(height)} H${g.x(end)} V${g.y(0)} Z`;
}

// Round outwards so both the text and the graph still enclose the true distance.
export function displayedBounds({ low, high }: ReturnType<typeof rectangles>) {
  return { lower: (Math.floor(low * 100) / 100).toFixed(2), upper: (Math.ceil(high * 100) / 100).toFixed(2) };
}
