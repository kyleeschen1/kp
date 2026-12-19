import { ftcStripBounds } from "./ftc-finite-strip.ts";

/** Units are seconds, metres and metres/second. A setting is constant across
 * a comparison. Resizing a window while simulating time is a different law. */
export type WatchWidth = 30 | 60;
export const runDuration = 90;
const slowestTime = 45;
const minimum = 11 / 4;
const curvature = 1 / 900;

export class RunningWatchGap extends Error {
  readonly status = "repair-required";
  readonly code: "outside-run" | "invalid-interval" | "unsupported-setting" | "invalid-position"
    | "invalid-score" | "unsupported-motion" | "stale-reference" | "missing-target";
  constructor(code: RunningWatchGap["code"], message: string) {
    super(message);
    this.name = "RunningWatchGap";
    this.code = code;
  }
}

function instant(t: number): number {
  if (!(t >= 0 && t <= runDuration) || !Number.isFinite(t))
    throw new RunningWatchGap("outside-run", "Choose a time from 0 to 90 seconds.");
  return t;
}

export function runSpeed(t: number): number {
  return minimum + curvature * (instant(t) - slowestTime) ** 2;
}

// Integrating around the midpoint cancels the odd term. This form preserves
// the mean of a thin strip without subtracting two nearly equal totals.
function intervalMean(start: number, width: number): number {
  return minimum + curvature * ((start - slowestTime + width / 2) ** 2 + width ** 2 / 12);
}

export function runDistance(t: number): number {
  return instant(t) * intervalMean(0, t);
}

export function readingAt(time: number, width: WatchWidth) {
  if (width !== 60 && width !== 30)
    throw new RunningWatchGap("unsupported-setting", "Select the 60- or 30-second watch.");
  const end = instant(time);
  const start = instant(end - width);
  const mean = intervalMean(start, width);
  // Factor v(end) − v(start) before comparing signs. The display can round
  // both speeds to the same numeral on either side of the true turning time.
  const turn = slowestTime + width / 2;
  const meanRate = 2 * (end - turn) * curvature;
  return {
    start, end, width, turn, now: runSpeed(end), earlier: runSpeed(start),
    mean, distance: width * mean, meanRate, distanceRate: width * meanRate,
    trend: meanRate === 0 ? "level" as const : meanRate > 0 ? "rising" as const : "falling" as const
  };
}

export type RunReading = ReturnType<typeof readingAt>;

export function runStrip(start: number, width: number) {
  instant(start);
  if (!Number.isFinite(width) || !(start + width > start))
    throw new RunningWatchGap("invalid-interval", "Choose a finite positive interval with distinct endpoints.");
  const end = instant(start + width);
  const v0 = runSpeed(start), v1 = runSpeed(end);
  const low = start <= slowestTime && slowestTime <= end ? minimum : Math.min(v0, v1);
  const mean = intervalMean(start, width);
  return {
    start, end, width, mean, area: width * mean, v0, v1,
    ...ftcStripBounds(width, low, Math.max(v0, v1))
  };
}

export type RunStrip = ReturnType<typeof runStrip>;

/** The strip is leveled at fixed width. Only after it has settled does
 * narrowing begin. The original speed trace always remains unchanged. */
export function leveledSpeed(strip: RunStrip, time: number, fraction: number) {
  if (!(time >= strip.start && time <= strip.end && fraction >= 0 && fraction <= 1)
    || !Number.isFinite(fraction))
    throw new RunningWatchGap("invalid-position", "Keep the leveling operation within the selected strip.");
  return (1 - fraction) * runSpeed(time) + fraction * strip.mean;
}

export function compareWindows(time: number, width: WatchWidth, h: number) {
  const original = readingAt(time, width);
  if (!(h > 0 && h < width) || !Number.isFinite(h))
    throw new RunningWatchGap("invalid-interval", "Use a positive shift shorter than the window.");
  const incoming = runStrip(original.end, h), outgoing = runStrip(original.start, h);
  const next = readingAt(incoming.end, width);
  const common = runStrip(outgoing.end, width - h);
  // The finite quotient of this quadratic is its rate at the midpoint.
  // This gives exact zero for the symmetric comparison at t=70 and h=10.
  const quotient = (2 * (original.end - original.turn) + h) * width * curvature;
  return { original, next, incoming, outgoing, common, h, quotient, change: h * quotient };
}

export type WatchComparison = ReturnType<typeof compareWindows>;

/** A limit has no finite rectangle, second time or division by zero. */
export function accumulationAt(x: number, h: number) {
  const value = runDistance(x);
  if (h === 0) return { kind: "limit" as const, x, value, slope: runSpeed(x) };
  const strip = runStrip(x, h);
  return { kind: "finite" as const, x, value, strip, slope: strip.mean, nextValue: runDistance(strip.end) };
}

export type AccumulationReading = ReturnType<typeof accumulationAt>;
