import { accumulationAt, runDistance, runSpeed, type AccumulationReading } from "../ftc-running-watch.ts";
import { interpolate, score, type WatchFrame } from "./score.ts";

export function oneEdge(frame: WatchFrame) {
  const { id, p } = frame;
  const { time: x, close, short } = score;
  const h = id === "increment" ? close * p
    : id === "narrow" ? interpolate(close, short, p)
    : id === "limit" ? short * (1 - p)
    : id === "derivative" || id === "total" ? 0 : close;
  const leveling = id === "level" ? p : ["total", "increment", "zoom"].includes(id) ? 0 : 1;
  const enlargement = id === "zoom" ? p : ["total", "increment"].includes(id) ? 0 : 1;
  // An empty comparison before the strip is drawn carries no derivative claim.
  const sample = id === "total" || (id === "increment" && h === 0) ? undefined : accumulationAt(x, h);
  const cursor = id === "total" ? x * p : x;
  const paired = ["narrow", "limit", "derivative"].includes(id);
  const lift = id === "secant" ? Math.min(1, p / .32) : paired ? 1 : 0;
  const secant = id === "secant" ? Math.max(0, (p - .32) / .68) : paired ? 1 : 0;
  return { x, h, sample, cursor, leveling, enlargement, lift, secant, dual: lift === 1,
    speed: runSpeed(x), distance: runDistance(x) };
}
export type OneEdge = ReturnType<typeof oneEdge>;

/** At an extremely short but finite width, rounding to two decimals would
 * claim the two bounds were already equal, or the duration was zero. */
export function precision(sample: AccumulationReading) {
  if (sample.kind === "limit") return 3;
  const { lowerHeight, upperHeight, mean } = sample.strip;
  const gap = Math.min(mean - lowerHeight, upperHeight - mean);
  return Math.min(7, Math.max(2, Math.ceil(-Math.log10(gap))));
}
