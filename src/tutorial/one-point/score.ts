import { documentPassageCadence } from "../../reader/preparation/document-passage-cadence.ts";
import { interval } from "../isolate-x/clock.ts";
import { comparison, commonStart, crossing, duration, factor, GrowthGap, horizon, income, money, percent, type Start } from "./model.ts";

export const address = "?view=ftc-tutorial&lesson=one-point";
export type Route = "full" | "graphs";
export type Lens = "income" | "ratio";
export type Settings = { start: Start; years: number; lens: Lens; route: Route };
export const initial: Settings = { start: 10000, years: 10, lens: "income", route: "full" };

export function settingsFrom(query: URLSearchParams): Settings {
  for (const key of ["cue", "p", "start", "years", "lens", "route"]) {
    if (query.getAll(key).length > 1 || query.get(key)?.trim() === "")
      throw new GrowthGap("invalid-position", "A reading setting is empty or repeated.");
  }
  if (query.has("p") && !query.has("cue"))
    throw new GrowthGap("invalid-position", "Choose a step for this position.");
  const start = commonStart(Number(query.get("start") ?? initial.start));
  const years = duration(Number(query.get("years") ?? initial.years));
  const lens = query.get("lens") ?? initial.lens;
  const route = query.get("route") ?? initial.route;
  if ((lens !== "income" && lens !== "ratio") || (route !== "full" && route !== "graphs"))
    throw new GrowthGap("invalid-position", "This reading or chart is unavailable.");
  return { start, years, lens, route };
}

export function link({ start, years, route, lens }: Settings, cue?: string, p = 1) {
  return address + "&start=" + start + "&years=" + years + "&route=" + route + "&lens=" + lens
    + (cue ? "&cue=" + cue + "&p=" + p : "");
}

export const acts = {
  start: "Two countries",
  compare: "Twice as much",
  time: "Finding the year",
  change: "Ten good years",
  test: "Change the assumption"
} as const;

export function story(start: Start, route: Route) {
  const ten = comparison(start, 10);
  const seventy = income(start, 70);
  const sequence = [
    { id: "decade", act: "start", span: 0,
      copy: "Two countries start at " + money(start) + " a year per person. After inflation, one grows at 2% a year and the other at 3%. Look at the gap after ten years." },
    { id: "lifetime", act: "start", span: 2,
      copy: "The faster country is about 10% ahead. Imagine both rates hold for a lifetime. Before you scroll, predict the gap after 70 years. Will one income be double the other?" },
    { id: "ratio", act: "compare", span: 1.35,
      copy: "Almost. To see how close, use the 2% country as the measuring stick. In each year divide both incomes by that country’s income. Its line settles at 1." },
    { id: "write", act: "compare", span: 1, math: true,
      copy: "Call the common starting income S. Each year multiplies one income by 1.03 and the other by 1.02. After t years, divide the first by the second." },
    { id: "cancel", act: "compare", span: 1, math: true,
      copy: "Both countries started with the same S. Dividing top and bottom by S leaves the ratio unchanged. The starting income drops out." },
    { id: "combine", act: "compare", span: 1.25, math: true,
      copy: "Both countries have had exactly t years. Pair each year’s 1.03 with that year’s 1.02. The same fraction repeats t times." },
    { id: "target", act: "time", span: 1.25, math: true,
      copy: "Call that fraction r. It’s about " + factor.toFixed(4) + ". Each country will double its own income sooner. To earn twice as much as the other country, the faster one needs the ratio to reach 2." },
    { id: "log", act: "time", span: 1.5, math: true,
      copy: "A logarithm tells us which power of r gives 2. Watch the exponent t move out on its own. The little r under the log tells us which base we started with." },
    { id: "crossing", act: "time", span: 1, math: true,
      copy: "The curve crosses the 2× line just after year 71. The decimal part of the answer assumes growth continues smoothly between annual readings." },
    { id: "annual", act: "time", span: 1.4,
      copy: route === "graphs"
        ? "After 70 years the faster country earns " + seventy.ratio.toFixed(2) + " times as much. Keep going. Year 71 just misses double. Year 72 is the first annual reading above it."
        : "Look at the annual readings on either side. At year 71, rounding to two decimals would give 2.00 too soon. Year 72 is the first year above double." },
    { id: "stop", act: "change", span: 1.8,
      copy: "What if the faster country gets only ten years at 3%? From then on both grow at 2%. As the extra years of faster growth fall away, what happens to the lead?" },
    { id: "flat", act: "change", span: 0,
      copy: "The faster country stays " + percent(ten.last.lead) + " ahead. Each year after the tenth, both incomes get multiplied by 1.02. That common factor cancels in the ratio." },
    { id: "dollars", act: "change", span: 1.6,
      copy: "Now count dollars. A 2% raise on a larger income adds more money. The gap grows from " + money(ten.then.gap) + " in year 10 to " + money(ten.last.gap) + " in year " + horizon + ", even as the percentage lead stays fixed." },
    { id: "try", act: "test", span: 1,
      copy: "Try 20 years at 3% instead of ten. Would that double the percentage lead? Switch between dollars and the ratio, then scroll for the explanation." }
  ] as const;
  return sequence.filter(beat => route === "full" || !("math" in beat));
}
export type Beat = ReturnType<typeof story>[number];
export type Moment = { cue: Beat["id"]; p: number };
export type Place = Moment & { offset: number };

// Use the card reader’s physical scroll cadence. A paragraph crosses the
// next one only during a hold, never while the algebra is in motion.
export function timeline(sequence: readonly Beat[], viewport: number) {
  const { read, act } = documentPassageCadence(viewport);
  let cursor = 0;
  const rows = sequence.map((beat, index) => {
    const top = cursor;
    const start = top + read;
    const end = start + Math.round(beat.span * act);
    cursor = end + read;
    return { beat, index, top, start, end, bottom: cursor };
  });
  function locate(cue: string, p: number) {
    const row = rows.find(r => r.beat.id === cue);
    if (!row || !(p >= 0 && p <= 1))
      throw new GrowthGap("invalid-position", "This moment is outside the selected reading.");
    return { ...row, position: row.start + (row.end - row.start) * p };
  }
  return {
    rows, length: cursor, locate,
    sample(distance: number) {
      const y = Math.max(0, Math.min(distance, cursor));
      const row = rows.find(r => y < r.bottom) ?? rows.at(-1)!;
      const p = row.beat.span ? Math.max(0, Math.min(1, (y - row.start) / (row.end - row.start))) : 1;
      const offset = y - (row.start + p * (row.end - row.start));
      const place: Place = { cue: row.beat.id, p, offset };
      const seam = y < row.start ? row.index : row.index + 1;
      const boundary = rows[seam]?.top;
      const t = boundary === undefined ? Infinity : (y - boundary) / read;
      const exchange = seam > 0 && t > -.77 && t < .45
        ? { next: seam, shift: interval(t, -.77, .45), mix: interval(t, -.39, .39) } : undefined;
      return { row, place, exchange };
    }
  };
}

export function explanation(beat: Beat, options: Settings) {
  const { start, years } = options;
  const { last } = comparison(start, years);
  switch (beat.id) {
    case "decade":
    case "lifetime": {
      const a = income(start, beat.id === "decade" ? 10 : 70);
      return "In year " + a.year + ", the two incomes are " + money(a.early) + " and " + money(a.steady) + ".";
    }
    case "ratio": return "At year 70 the ratio is " + income(start, 70).ratio.toFixed(4) + ".";
    case "annual": return [horizon - 1, horizon].map(t => "Year " + t + " · " + income(start, t).ratio.toFixed(4) + " times").join(". ") + ".";
    case "stop": case "flat": return "From year 10 onward the ratio is " + comparison(start, 10).last.ratio.toFixed(4) + ".";
    case "dollars": return "At year 72 the incomes are " + money(comparison(start, 10).last.early) + " and " + money(last.steady) + ".";
    case "try": return summary(options);
    case "crossing": return "The interpolated crossing is " + crossing.toFixed(2) + " years.";
    default: return "";
  }
}

export function summary({ start, years }: Settings) {
  const { last } = comparison(start, years);
  return "After " + years + (years === 1 ? " year" : " years") + " at 3%, the lead in year 72 is "
    + percent(last.lead) + ", or " + money(last.gap) + " per person.";
}
