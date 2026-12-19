import { documentPassageOperation } from "../../reader/app/document-passage-progress.ts";
import { documentPassageCadence } from "../../reader/preparation/public-api.ts";
import { sampleKpReaderScrollProgress } from "../../reader/runtime/continuous-scroll-clock.ts";
import { rateStops } from "./score.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import type { Cue, CueId, Passage } from "./score.ts";

/** One reversible document clock. A prose-only cue consumes just the space
 * of its paragraph. The act interval is independent of viewport size. */
export type EssayPause = "definition" | "recall" | undefined;

export function passageGeometry(passage: Passage, heights: readonly number[], height: number,
  compareEdges: boolean | "essay" = false) {
  const { read, act } = documentPassageCadence(height);
  let cursor = 0;
  const operation = documentPassageOperation(0, 1000);
  const rows = passage.cues.map((source, i) => {
    const cue: Cue = source;
    const essay = compareEdges === "essay";
    const space = Math.ceil(heights[i] ?? 0);
    if (!Number.isFinite(space) || space <= 0)
      throw new RunningWatchGap("invalid-score", `No measured text for ${cue.id}.`);
    const top = cursor;
    const lead = essay ? Math.max(read, space) : read;
    const start = cue.action ? top + lead : top;
    const end = cue.action ? start + act : top;
    // Revisit the recorded average and compare the two seconds while the
    // watch is stopped. Leave the versioned moments at puzzle/1 and shared/1
    // and preserve the separate reading offset on Back.
    const trace = compareEdges && cue.id === "puzzle" ? lead + act : 0;
    const pairing = compareEdges && cue.id === "shared" ? (essay ? 4 : 3) * act + lead : 0;
    // The definition and the return are readings of an existing endpoint,
    // never additional seconds on the watch or new evidence addresses.
    const pause: EssayPause = !essay ? undefined : cue.id === "puzzle" ? "definition"
      : cue.id === "cancel" ? "recall" : undefined;
    const settled = end + trace + pairing + space;
    cursor = settled + (pause ? lead + read : 0);
    const geometry = { stops: [
      { positionPx: start, progressPermille: 0 },
      { positionPx: end, progressPermille: 1000 }
    ] };
    return { id: source.id, top, start, end, bottom: cursor, geometry, pairing, trace, settled, pause, lead };
  });
  return {
    rows, length: cursor,
    seek(id: CueId, p: number) {
      const row = rows.find(item => item.id === id);
      if (!row || !Number.isFinite(p) || p < 0 || p > 1)
        throw new RunningWatchGap("invalid-position", `No such moment in ${id}.`);
      if (row.pairing) return row.top + row.pairing / 2;
      if (row.trace) return row.top + row.trace;
      return row.start === row.end ? row.top : operation.seek(row.geometry, p).position;
    },
    sample(y: number, reduced = false) {
      if (!Number.isFinite(y)) throw new RunningWatchGap("invalid-position", "Missing document position.");
      const i = rows.findIndex(row => y < row.bottom);
      const index = i < 0 ? rows.length - 1 : i;
      const row = rows[index]!;
      const value = row.start === row.end ? 1 :
        operation.fraction(sampleKpReaderScrollProgress(y, row.geometry) * 1000);
      const stops = row.id === "opening" ? 2 : 1;
      const p = !reduced ? value : row.id === "minus" && value >= .3 && value < .7
        ? rateStops.differentiated : Math.round(value * stops) / stops;
      // Prose reads during its paragraph. An operation reads before the
      // first moving frame, while the native source is still.
      const readEnd = row.start === row.top ? row.bottom : row.start;
      const reading = reduced ? 1 : Math.max(0, Math.min(1, (y - row.top) / (readEnd - row.top)));
      const pairing = row.pairing ? Math.min(1, Math.max(0, (y - row.top) / row.pairing)) : 0;
      const trace = row.trace ? Math.min(1, Math.max(0, (y - row.top - row.lead) / act)) : 1;
      const average = reduced ? Math.round(trace) : trace;
      const pause = y >= row.settled ? row.pause : undefined;
      return { id: row.id, index, p, value, reading, pairing, average, pause, release: reduced ? 0 :
        Math.min(1, Math.max(0, (y - row.end) / (row.bottom - row.end))) };
    }
  };
}
