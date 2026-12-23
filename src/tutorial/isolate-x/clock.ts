import { documentPassageOperation } from "../../reader/app/document-passage-progress.ts";
import { documentPassageCadence } from "../../reader/preparation/public-api.ts";
import { sampleKpReaderScrollProgress } from "../../reader/runtime/continuous-scroll-clock.ts";
import { AlgebraGap, type Cue } from "./score.ts";

export function interval(p: number, a: number, b: number) {
  const u = Math.max(0, Math.min(1, (p - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

export type Place = { cue: string; p: number; offset: number };

export function lessonClock(cues: readonly Cue[], viewport: number) {
  const { read, act } = documentPassageCadence(viewport);
  const op = documentPassageOperation(0, 1000);
  let cursor = 0;
  const rows = cues.map((cue, index) => {
    const top = cursor;
    const start = top + (cue.action ? read : 0);
    const end = start + (cue.action ? act : 0);
    const geometry = { stops: [
      { positionPx: start, progressPermille: 0 }, { positionPx: end, progressPermille: 1000 }
    ] };
    cursor = end + (cue.action ? read : read * 2);
    return { cue, index, top, start, end, bottom: cursor, geometry };
  });
  return {
    rows, length: cursor,
    // Reading-only links land inside the hold, clear of either handoff.
    readingOffset: read,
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
      const seam = y < row.top + read ? row.index : row.index + 1;
      const boundary = rows[seam]?.top;
      const t = boundary === undefined ? Infinity : (y - boundary) / read;
      const prose = seam > 0 && t > -.9 && t < .22
        ? { next: seam, slide: interval(t, -.9, .18), mix: interval(t, -.22, .22) }
        : undefined;
      return { row, prose, place: { cue: row.cue.id, p, offset } };
    }
  };
}
