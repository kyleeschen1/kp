import { documentPassageOperation } from "../../reader/app/document-passage-progress.ts";
import { documentPassageCadence } from "../../reader/preparation/public-api.ts";
import { sampleKpReaderScrollProgress } from "../../reader/runtime/continuous-scroll-clock.ts";
import { AlgebraGap, factorsOf, type Cue } from "./score.ts";

export function interval(p: number, a: number, b: number) {
  const u = Math.max(0, Math.min(1, (p - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

export type Place = { cue: string; p: number; offset: number };

// Distances are CSS pixels on the same reversible document clock. Give a
// relation its own withdrawal and return so it never asserts a partial sum.
export const entrance = 72;
export const practiceWindow = { withdraw: .2, introduce: .67, settled: .85 } as const;

export function notationTiming(before: Cue | undefined, cue: Cue, act: number) {
  const action = cue.action;
  const rebuilding = action === "check" || action === "reset" || action === "reduce" ||
    action === "read-log" || action === "expand";
  const edge = rebuilding ? entrance : 0;
  const build = action === "expand" ? factorsOf(cue.line) : undefined;
  const fold = action === "reduce" && before ? factorsOf(before.line) : undefined;
  if (action === "expand" && !build) throw new AlgebraGap("unsupported-motion", "Expansion needs an ordered product.");
  // A reduction keeps the leading factor. Retire the rest in reverse
  // order before compacting. More factors buy more distance, not faster ink.
  const stride = Math.round(entrance * .7);
  const extra = build ? stride * (build.count - 1) : fold ? stride * (fold.count - 2) : 0;
  const span = action === "new-problem" ? 2 * act
    : action === "cancel-factor" || action === "cancel-sum" ? Math.max(act, Math.ceil(entrance / .2)) : act;
  const lead = fold ? extra : 0;
  const duration = 2 * edge + span + extra;
  const local = (p: number) => p * duration - edge;
  const body = (p: number) => Math.min(1, Math.max(0, (local(p) - lead) / span));
  return {
    duration, body,
    relation: rebuilding ? (p: number) => 1 - interval(p * duration, 0, edge)
      + interval(p * duration, duration - edge, duration) : undefined,
    presence(leaving: boolean, id: string | undefined) {
      const sequence = leaving ? fold : build;
      let position = 0;
      if (sequence) {
        const rank = id ? sequence.order.get(id) : undefined;
        if (rank === undefined || (leaving && rank === 0))
          throw new AlgebraGap("missing-target", "Unassigned product ink.");
        position = leaving ? sequence.count - 1 - rank : rank;
      }
      const start = leaving ? 0 : lead + span * (build ? .42 : action === "balance" ? .52 : .69);
      const at = start + position * stride;
      return (p: number) => interval(local(p), at, at + entrance);
    }
  };
}

export function lessonClock(cues: readonly Cue[], viewport: number) {
  const { read, act } = documentPassageCadence(viewport);
  const op = documentPassageOperation(0, 1000);
  let cursor = 0;
  const rows = cues.map((cue, index) => {
    const top = cursor;
    // A section has a distinct orientation before any algebra. Preserve
    // the same addressable [0,1] interval for the operation itself.
    const orient = cue.section === "exponent" ? 4 : cue.section === "compare" ? 3 : 1;
    const start = top + read * orient;
    const timing = notationTiming(cues[index - 1], cue, act);
    const end = start + (cue.action ? timing.duration : 0);
    const geometry = { stops: [
      { positionPx: start, progressPermille: 0 }, { positionPx: end, progressPermille: 1000 }
    ] };
    cursor = end + read;
    return { cue, index, top, start, end, bottom: cursor, geometry, timing };
  });
  return {
    rows, length: cursor,
    readingOffset(cue: Cue) {
      const row = rows.find(r => r.cue === cue);
      return row && !cue.action && row.index ? row.start - row.top : 0;
    },
    seek({ cue, p, offset }: Place) {
      const row = rows.find(r => r.cue.id === cue);
      if (!row || !Number.isFinite(p) || p < 0 || p > 1 || !Number.isFinite(offset))
        throw new AlgebraGap("invalid-position", "Choose a step and a position from zero to one.");
      const y = row.cue.action ? op.seek(row.geometry, p).position : row.top;
      return Math.max(row.top, Math.min(row.bottom - 1, y + offset));
    },
    sample(y: number) {
      const row = rows.find(r => r.bottom > y) ?? rows.at(-1)!;
      const p = row.cue.action ? op.fraction(sampleKpReaderScrollProgress(y, row.geometry) * 1000) : 0;
      const offset = y - (row.cue.action ? op.seek(row.geometry, p).position : row.top);
      // Move only during the reading holds. Make room above the equation
      // before the next paragraph becomes the stronger of the two.
      const seam = y < row.start ? row.index : row.index + 1;
      const boundary = rows[seam]?.top;
      const t = boundary === undefined ? Infinity : (y - boundary) / read;
      const prose = seam > 0 && !rows[seam]?.cue.section && t > -.9 && t < .22
        ? { next: seam, slide: interval(t, -.9, .18), mix: interval(t, -.22, .22) }
        : undefined;
      return { row, prose, place: { cue: row.cue.id, p, offset } };
    }
  };
}
