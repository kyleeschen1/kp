import { documentPassageOperation } from "../../reader/app/document-passage-progress.ts";
import { documentPassageCadence } from "../../reader/preparation/public-api.ts";
import { sampleKpReaderScrollProgress } from "../../reader/runtime/continuous-scroll-clock.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { areaSteps, unitSteps } from "./essay-copy.ts";
import { interval } from "./cancellation.ts";
import { displayedBounds, rectangles } from "./essay-strips.ts";
import { watchFrame } from "./score.ts";

const minute = watchFrame("minute", 1);
const partitions = [4, 8, 16, 32, 64, 128].map(count => rectangles(minute.reading, count));

export function distanceBounds(partition: ReturnType<typeof rectangles>) {
  const { lower, upper } = displayedBounds(partition);
  return `${lower} m < distance < ${upper} m`;
}

export type Study = "area" | "seconds";
export type ProductPlace = { step: "product" | "units"; offset: number };

export function areaClock(viewport: number, study: Study = "area") {
  const { read, act, hold } = documentPassageCadence(viewport);
  const operation = documentPassageOperation(0, 1000);
  const rows = (study === "area" ? areaSteps : unitSteps).map((id, i) => {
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
    // Progress alone cannot distinguish the reading pause from the start
    // of the motion. Keep the offset within the interrupted thought.
    productPlace(y: number): ProductPlace | undefined {
      const row = rows.find(item => y >= item.start && y < item.end);
      if (study !== "area" || !row || (row.id !== "product" && row.id !== "units")) return;
      return { step: row.id, offset: y - row.start };
    },
    restoreProduct(value: unknown) {
      if (study !== "area" || !value || typeof value !== "object" ||
          !("step" in value) || (value.step !== "product" && value.step !== "units") ||
          !("offset" in value) || typeof value.offset !== "number" ||
          !Number.isFinite(value.offset) || value.offset < 0 || value.offset >= hold)
        throw new RunningWatchGap("invalid-position", "Missing point in the area explanation.");
      return rows.find(row => row.id === value.step)!.start + value.offset;
    },
    sample(y: number, reduced: boolean) {
      if (!Number.isFinite(y)) throw new RunningWatchGap("invalid-position", "Missing area position.");
      const row = rows.find(item => y < item.end) ?? rows.at(-1)!;
      const value = operation.fraction(sampleKpReaderScrollProgress(y, row.geometry) * 1000);
      const id = row.id;
      const p = id === "distance" ? 1 : reduced ? Math.round(value) : value;
      const frame = id === "steady" || id === "product" || id === "units" || id === "distance"
        ? watchFrame("rectangle", id === "steady" ? p : 1) : minute;
      const measure = id === "steady" && p === 1 ? 0 : id === "product" ? p
        : id === "units" || id === "distance" ? 1 : undefined;
      const partition = id === "bounds" ? partitions[0]
        : id === "refine" ? partitions[Math.round(value * (partitions.length - 1))] : undefined;
      // Wait for the factors to arrive at their native product before
      // lifting it. Put it back before revealing the two distances.
      const units = study === "seconds" && id === "units";
      const lift = !units ? 0 : reduced ? 1
        : interval(p, 0, .24) * (1 - interval(p, .74, 1));
      const cancel = units ? interval(p, .24, .74) : interval(p, .08, .72);
      return { id, p, frame, measure, partition, lift, cancel };
    }
  };
}

export type AreaSample = ReturnType<ReturnType<typeof areaClock>["sample"]>;
