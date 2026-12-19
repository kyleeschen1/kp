import { documentPassageOperation } from "../../reader/app/document-passage-progress.ts";
import { documentPassageCadence } from "../../reader/preparation/public-api.ts";
import { sampleKpReaderScrollProgress } from "../../reader/runtime/continuous-scroll-clock.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { areaSteps } from "./essay-copy.ts";
import { displayedBounds, rectangles } from "./essay-strips.ts";
import { watchFrame } from "./score.ts";

const minute = watchFrame("minute", 1);
const partitions = [4, 8, 16, 32, 64, 128].map(count => rectangles(minute.reading, count));

export function distanceBounds(partition: ReturnType<typeof rectangles>) {
  const { lower, upper } = displayedBounds(partition);
  return `${lower} m < distance < ${upper} m`;
}

export function areaClock(viewport: number) {
  const { read, act, hold } = documentPassageCadence(viewport);
  const operation = documentPassageOperation(0, 1000);
  const rows = areaSteps.map((id, i) => {
    const start = i * hold;
    return { id, start, end: start + hold, geometry: { stops: [
      { positionPx: start + read, progressPermille: 0 },
      { positionPx: start + read + act, progressPermille: 1000 }
    ] } };
  });
  // The last sentence is the destination. No empty travel beyond it.
  const length = rows.at(-1)!.start;
  return {
    rows, length,
    sample(y: number, reduced: boolean) {
      if (!Number.isFinite(y)) throw new RunningWatchGap("invalid-position", "Missing area position.");
      const row = rows.find(item => y < item.end) ?? rows.at(-1)!;
      const value = operation.fraction(sampleKpReaderScrollProgress(y, row.geometry) * 1000);
      const id = row.id;
      const p = reduced ? Math.round(value) : value;
      const frame = id === "steady" || id === "product" || id === "units"
        ? watchFrame("rectangle", id === "steady" ? p : 1) : minute;
      const measure = id === "steady" && p === 1 ? 0 : id === "product" ? p : id === "units" ? 1 : undefined;
      const partition = id === "bounds" ? partitions[0]
        : id === "refine" ? partitions[Math.round(value * (partitions.length - 1))] : undefined;
      return { id, p, frame, measure, partition };
    }
  };
}

export type AreaSample = ReturnType<ReturnType<typeof areaClock>["sample"]>;
