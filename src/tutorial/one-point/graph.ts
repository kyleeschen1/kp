import { plot, watchInk } from "../running-watch/plot.ts";
import { interval } from "../isolate-x/clock.ts";
import { crossing, horizon, income, money, type Start } from "./model.ts";
import type { Frame } from "./frame.ts";

const mix = (a: number, b: number, p: number) => a + (b - a) * p;
// A fractional point above the threshold must never be labelled "Year 71".
const yearLabel = (t: number) => Number.isInteger(t) ? "Year " + t : t.toFixed(2) + " yr";

export function growthPlot(svg: SVGSVGElement, start: Start) {
  const ink = watchInk(svg);
  let width = 0, height = 0, last = "";
  function resize() {
    width = svg.clientWidth;
    height = svg.clientHeight;
    last = "";
  }
  function draw(f: Frame) {
    const { year, cutoff, relative, zoom } = f;
    svg.style.opacity = String(f.focus);
    const key = [year, cutoff, relative, zoom, f.goal, f.crossing, f.yearMark].join("/");
    if (key === last || !width || !height) return;
    last = key;
    const end = income(start, year, cutoff);
    // Zoom about the last observation. Both axes approach the same two
    // annual samples, so the crossing never walks off the screen.
    const span = year * (2 / year) ** zoom;
    const begin = year - span;
    const low = Math.min(2 - .026 ** zoom, income(start, begin, cutoff).ratio);
    const high = 2 + .13 * (.026 / .13) ** zoom;
    const extent = width - mix(start === 20000 ? 85 : 78, 18, interval(zoom, .5, 1));
    const travel = Math.min(1, (year - 10) / 60);
    const right = extent * mix(.61, 1, travel);
    const left = mix(8, 42, zoom);
    const floor = height - 28;
    const { x, y } = plot("growth", right - left, floor - 13, [begin, year], [0, 1], left, 13);
    const ratio = (v: number) => (v - low) / (high - low);
    const level = (v: number) => (v - start) / (end.early - start) * mix(.53, .93, travel);
    const at = (t: number) => {
      const a = income(start, t, cutoff);
      return { x: x(t), fast: y(mix(level(a.early), ratio(a.ratio), relative)),
        slow: y(mix(level(a.steady), ratio(1), relative)) };
    };
    const times = Array.from({ length: 97 }, (_, i) => i === 96 ? year : begin + span * i / 96);
    if (cutoff > begin && cutoff < year) times.splice(Math.ceil(96 * (cutoff - begin) / span), 0, cutoff);
    const samples = times.map(at);
    const fast = samples.map(a => a.x + " " + a.fast).join(" L");
    const slow = samples.map(a => a.x + " " + Math.min(floor, a.slow));
    const fade = 1 - interval(zoom, 0, .12);
    const units = Math.abs(2 * relative - 1);
    const labels = 1 - interval(zoom, .04, .5);
    const detail = interval(zoom, .89, 1);
    const rel = relative > .5;
    const finish = at(year);
    const text = (id: string, u: number, v: number, value: string, alpha: number, role = "", align = "middle") =>
      ink.tick(id, u, v, value, role, align).setAttribute("opacity", String(alpha));
    ink.start();
    ink.line("floor", "grid", left, floor, extent, floor);
    if (fade) {
      ink.path("difference", "fill leaving", "M" + fast + " L" + slow.slice().reverse().join(" L") + " Z", .42 * fade);
      ink.path("steady", "trace entering", "M" + slow.join(" L"), fade);
      ink.dot("steady-end", "entering", right, Math.min(floor, finish.slow), 3.6).setAttribute("opacity", String(fade));
    }
    if (f.goal) {
      const target = y(ratio(2));
      ink.line("double", "guide", left, target, right, target, f.goal);
      text("two", left, target - 6, "2×", f.goal, "axis-time", "start");
    }
    if (f.yearMark) {
      const mark = at(cutoff);
      ink.line("until", "guide", mark.x, 5, mark.x, floor, f.yearMark);
      ink.dot("bend", "leaving", mark.x, mark.fast, 3.5).setAttribute("opacity", String(f.yearMark));
      text("cutoff", Math.max(left + 25, mark.x), floor + 19, yearLabel(cutoff), f.yearMark * interval(right - mark.x, 56, 78));
    }
    ink.path("early", "trace leaving", "M" + fast);
    ink.dot("early-end", "leaving", right, finish.fast, 3.6);
    if (f.crossing) {
      const u = x(crossing), v = y(ratio(2));
      ink.line("when", "guide", u, v, u, floor, f.crossing * (1 - detail));
      ink.dot("hit", "axis-time", u, v, 4).setAttribute("opacity", String(f.crossing * (1 - detail)));
    }
    if (detail) {
      for (const t of [horizon - 2, horizon - 1, horizon]) {
        const a = at(t);
        ink.dot("observation-" + t, "leaving", a.x, a.fast, 4).setAttribute("opacity", String(detail));
        ink.line("guide-" + t, "grid", a.x, a.fast, a.x, floor, detail);
        text("year-" + t, a.x, floor + 19, String(t), detail);
      }
    }
    if (labels) {
      const clearance = x(cutoff) - left;
      const until = 1 - f.yearMark * (1 - interval(clearance, 84, 106));
      text("origin", left, floor + 19, rel ? "1×" : money(start), fade * units * until, "", "start");
      text("end", right, floor + 19, yearLabel(year), labels, "axis-time");
      const gap = Math.max(0, 24 - (finish.slow - finish.fast));
      const cap = Math.min(finish.fast - 12, gap);
      const early = finish.fast - cap, steady = Math.min(floor, finish.slow + gap - cap);
      for (const [id, role, base, pos, value] of [
        ["upper", "leaving", finish.fast, early, rel ? end.ratio.toFixed(4) + "×" : money(end.early)],
        ["lower", "entering", finish.slow, steady, rel ? "1×" : money(end.steady)]
      ] as const) {
        const visible = id === "lower" ? fade : labels;
        if (!visible) continue;
        ink.line(id + "-leader", role, right + 4, Math.min(floor, base), right + 11, pos, visible * .6);
        text(id, right + 14, pos + 5, value, visible * units, role + " axis-time", "start");
      }
    }
    ink.finish();
  }
  return { resize, draw };
}
