import { interval } from "../isolate-x/clock.ts";
import { horizon } from "./model.ts";
import type { Formula } from "./formulas.ts";
import type { Moment, Settings } from "./score.ts";

export type Frame = {
  year: number; cutoff: number; relative: number; zoom: number;
  goal: number; crossing: number; focus: number; yearMark: number;
  advantage: number; cash: number; pair: number; controls: number;
  math?: readonly [Exclude<Formula, "write">, number]; mathOpacity: number;
};

const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const first: Frame = {
  year: 10, cutoff: horizon, relative: 0, zoom: 0, goal: 0, crossing: 0, focus: 1, yearMark: 0,
  advantage: 1, cash: 0, pair: 0, controls: 0, mathOpacity: 0
};
const relative = { ...first, year: 70, relative: 1 };
const formula = { ...relative, focus: .51, advantage: 0, mathOpacity: 1 };
const goal = { ...formula, goal: 1, year: horizon };
const detail = { ...goal, crossing: 1, focus: 1 };
const stopped = { ...relative, cutoff: 10, year: horizon, yearMark: 1 };

export function frame({ cue, p }: Moment, settings: Settings): Frame {
  const u = interval(p, 0, 1);
  switch (cue) {
    case "decade": return first;
    case "lifetime": return { ...first, year: mix(10, 70, u) };
    case "ratio": return { ...relative, relative: u };
    case "write": return { ...formula, focus: mix(1, formula.focus, u), math: ["cancel", 0],
      advantage: 1 - interval(p, 0, .32), mathOpacity: interval(p, .34, .95) };
    case "cancel": case "combine": return { ...formula, math: [cue, p] };
    case "target": return { ...goal, math: [cue, p], goal: interval(p, .62, 1), year: mix(70, horizon, u) };
    case "log": return { ...goal, math: ["log", p] };
    case "crossing": return { ...detail, math: [cue, p], focus: mix(formula.focus, 1, u), crossing: interval(p, .43, .96) };
    case "annual": {
      const brief = settings.route === "graphs";
      return { ...detail, year: brief ? mix(70, horizon, interval(p, 0, .3)) : horizon,
        goal: brief ? interval(p, 0, .27) : 1,
        crossing: brief ? interval(p, .16, .36) : 1,
        zoom: interval(p, .24, .94), pair: interval(p, .62, 1),
        ...(brief ? { advantage: 1 - interval(p, 0, .27), mathOpacity: 0 }
          : { math: ["crossing", 1] as const, mathOpacity: 1 - interval(p, 0, .29) }) };
    }
    case "stop": return { ...stopped, zoom: 1 - interval(p, 0, .33),
      goal: 1 - interval(p, .32, .48), crossing: 1 - interval(p, .23, .35),
      cutoff: mix(horizon, 10, interval(p, .37, 1)), yearMark: interval(p, .37, .5),
      pair: 1 - interval(p, 0, .26), advantage: interval(p, .35, .58) };
    case "flat": return stopped;
    case "dollars": return { ...stopped, relative: 1 - u,
      advantage: 1 - interval(p, 0, .36), cash: interval(p, .48, 1) };
    case "try": return { ...stopped, relative: settings.lens === "ratio" ? interval(p, 0, .97) : 0,
      cutoff: mix(10, settings.years, interval(p, 0, .97)), advantage: 0, cash: 1 - interval(p, 0, .36), controls: interval(p, .43, .97) };
  }
}
