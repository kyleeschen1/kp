import { fixed } from "./plot.ts";
import type { WatchFrame } from "./score.ts";

interface Guidance {
  question: string;
  detail?: string;
  result: string;
  description: string;
}

/** The moving formula is hidden from assistive technology. Describe its
 * settled meaning at the same stop, including when motion is reduced. */
export function cancellationGuide({ id, p, reading, comparison }: WatchFrame): Guidance | undefined {
  switch (id) {
    case "shared": {
      const start = comparison.next.start;
      return {
        question: "What do the two minutes share?",
        detail: `C is the distance you ran in the same ${reading.end - start} seconds.`,
        result: "",
        description: `The shaded overlap runs from second ${start} to second ${reading.end}.`
      };
    }
    case "collect":
      return {
        question: "Follow C into both totals.",
        result: p === 1 ? "ΔD is the new distance minus the old distance." : "",
        description: "The new minute contains C plus the incoming strip. The old minute contains the outgoing strip plus C."
      };
    case "subtract":
      return {
        question: "Subtract the whole old minute.",
        result: p === 1 ? "The minus sign applies to both out and C." : "",
        description: "C plus in, minus out, minus C."
      };
    case "cancel":
      return {
        question: "Follow the two C’s back to the graph.",
        result: p === 1 ? `The minute loses ${fixed(-comparison.change)} m. Your average falls.` : "",
        description: "The same distance is added and subtracted. Only the incoming distance minus the outgoing distance remains."
      };
    default: return undefined;
  }
}
