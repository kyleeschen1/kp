/** Two hypothetical economies. A dollar always means the same purchasing
 * power. Income is annual real income per person, not accumulated savings. */
export class GrowthGap extends Error {
  readonly status = "repair-required";
  readonly code: "invalid-position" | "invalid-score" | "unsupported-motion" | "missing-target";
  constructor(code: GrowthGap["code"], message: string) {
    super(message);
    this.code = code;
  }
}

export const rates = { steady: 1.02, early: 1.03 } as const;
export const factor = rates.early / rates.steady;
export const crossing = Math.log(2) / Math.log(factor);
// Take the next annual observation after the exact crossing. A rounded
// ratio (2.00 at year 71) must never decide the answer or position the marker.
export const horizon = Math.ceil(crossing);
export const starts = [5000, 10000, 20000] as const;
export type Start = typeof starts[number];

export function commonStart(value: number): Start {
  const start = starts.find(n => n === value);
  if (!start) throw new GrowthGap("invalid-position", "Choose a listed starting income.");
  return start;
}
export function duration(value: number) {
  if (!Number.isInteger(value) || value < 0 || value > horizon)
    throw new GrowthGap("invalid-position", "Choose a whole number of years from 0 to " + horizon + ".");
  return value;
}

// Fractional years interpolate annual factors for the moving pen. Only
// whole-year settings are accepted from a reader or a saved link.
export function income(start: Start, year: number, advantage = horizon) {
  if (!(year >= 0 && year <= horizon && advantage >= 0 && advantage <= horizon))
    throw new GrowthGap("invalid-position", "The comparison is outside the illustrated years.");
  const yearsAhead = Math.min(year, advantage);
  const steady = start * rates.steady ** year;
  const ratio = factor ** yearsAhead;
  const early = steady * ratio;
  return { year, steady, early, ratio, gap: early - steady, lead: (ratio - 1) * 100 };
}

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const money = (n: number) => dollars.format(n);
export const percent = (n: number) => Number(n.toFixed(2)) + "%";

export function comparison(start: Start, years: number) {
  const end = duration(years);
  const then = income(start, end);
  const last = income(start, horizon, end);
  return { then, last, doubles: end >= horizon };
}
