import { interval } from "./cancellation.ts";
import { interpolate } from "./score.ts";
import type { Scales } from "./minute-graph.ts";
import type { RunStrip, WatchComparison } from "../ftc-running-watch.ts";

// Both strips stay on the time axis. Only the horizontal scale changes,
// equally for each second. Never normalize the two heights independently.
export function compareStrips(scales: Scales, comparison: WatchComparison, progress: number, reduced: boolean) {
  const { curve: g, w } = scales;
  const { outgoing, incoming } = comparison;
  const travel = reduced ? Number(progress >= .2 && progress < .84)
    : interval(progress, .08, .36) * (1 - interval(progress, .71, .99));
  const base = g.y(0);
  const width = Math.min(84, w * .215);
  const offset = width / 2 + Math.min(16, w * .04);
  function project(strip: RunStrip, sign: -1 | 1) {
    const left = g.x(strip.start), right = g.x(strip.end);
    const center = interpolate((left + right) / 2, w / 2 + sign * offset, travel);
    const size = interpolate(right - left, width, travel);
    const scale = size / (right - left);
    const shift = center - (left + right) * scale / 2;
    return { center, size, left: center - size / 2, right: center + size / 2,
      transform: `translateX(${shift}px) scaleX(${scale})` };
  }
  const step = progress < .42 ? "compare" : progress < .55 ? "distances"
    : progress < .71 ? "difference" : progress < .99 ? "restore" : "common";
  return { travel, step, base, leaving: project(outgoing, -1), entering: project(incoming, 1) } as const;
}
