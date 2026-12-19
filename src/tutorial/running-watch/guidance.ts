import { renderKpFocusDeckAnnotation } from "../focus-deck-annotation.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { fixed, type Plot } from "./plot.ts";
import { interval } from "./cancellation.ts";
import { cueById, score, type CueId, type WatchFrame } from "./score.ts";
import type { WatchTarget } from "./attention.ts";

const sharedSeconds = score.width - score.short;

// Retain the previous statement even on a cold seek or in reverse.
const thoughts = {
  shared: { before: "Both minutes share ", phrase: "one stretch", after: ".", target: "common" },
  collect: { before: "Follow ", phrase: "C", after: " into both totals.", target: "common" },
  subtract: { before: "Subtract ", phrase: "the whole old minute", after: ".", target: "remove" },
  cancel: { before: "Trace ", phrase: "both C’s", after: " back to the graph.", target: "common" }
} as const satisfies Partial<Record<CueId, {
  before: string; phrase: string; after: string; target: WatchTarget;
}>>;
const sentence = (id: keyof typeof thoughts) => {
  const { before, phrase, after } = thoughts[id];
  return before + phrase + after;
};

export function returnThought({ id, p, focus }: WatchFrame, reading: number) {
  if (id !== "shared" && id !== "collect" && id !== "subtract" && id !== "cancel") return;
  const previous = id === "shared" ? cueById("out").question
    : sentence(id === "collect" ? "shared" : id === "subtract" ? "collect" : "subtract");
  const thought = thoughts[id];
  if (!focus.includes(thought.target) && !(id === "cancel" && focus.includes("incoming")))
    throw new RunningWatchGap("missing-target", `The reading lost its reference at ${id}.`);
  const pointing = interval(reading, .42, .94);
  const edges = id === "cancel" && focus.includes("incoming") ? interval(p, .7, 1) : 0;
  return {
    ...thought, previous, pointing, edges, arrival: interval(reading, 0, .34),
    // The area survives on the graph even after it drops out of the difference.
    area: id === "shared" ? pointing : id === "collect" ? pointing * (1 - interval(p, 0, .52))
      : id === "cancel" ? interval(p, .18, .61) * (1 - edges) : 0
  };
}

/** The label follows the measured origin of C, never a travelling copy.
 * Keep it in the caption if the whole line cannot fit inside the overlap. */
export function mountOverlapLabel(surface: HTMLElement) {
  surface.classList.add("kp-annotation-plane");
  surface.insertAdjacentHTML("beforeend", renderKpFocusDeckAnnotation({
    entityId: "common", text: `distance in ${sharedSeconds} seconds`, role: "meta"
  }));
  const label = surface.querySelector<HTMLElement>('[data-kp-focus-deck-annotation="common"]')!;
  const origin = surface.querySelector<HTMLElement>('[data-origin="common"]');
  if (!origin) throw new RunningWatchGap("missing-target", "The shared distance needs its label on the graph.");
  return (curve: Plot) => {
    const box = surface.getBoundingClientRect();
    const line = label.getBoundingClientRect();
    const fits = line.left > box.left + curve.x(score.time - score.width + score.short)
      && line.right < box.left + curve.x(score.time)
      && line.top >= origin.getBoundingClientRect().bottom
      && line.bottom < box.top + curve.y(0);
    label.toggleAttribute("data-fits", fits);
    return fits;
  };
}

export interface Guidance {
  question: string;
  detail?: string;
  result: string;
  description: string;
  overlap: number;
  strips: number;
}

/** The moving formula is hidden from assistive technology. Describe its
 * settled meaning at the same stop, including when motion is reduced. */
export function cancellationGuide({ id, p, reading, comparison, focus }: WatchFrame): Guidance | undefined {
  switch (id) {
    case "shared": {
      const start = comparison.next.start;
      return {
        question: "What do the two minutes share?",
        detail: `C is how far you ran in the ${sharedSeconds} seconds they share.`,
        overlap: 1, strips: 0,
        result: "",
        description: `The shaded overlap runs from second ${start} to second ${reading.end}.`
      };
    }
    case "collect":
      return {
        question: "Follow C into both totals.",
        overlap: 1 - interval(p, 0, .76), strips: 0,
        result: p === 1 ? "ΔD is the new distance minus the old distance." : "",
        description: "The new minute contains C plus the incoming strip. The old minute contains the outgoing strip plus C."
      };
    case "subtract":
      return {
        question: "Subtract the whole old minute.",
        overlap: 0, strips: 0,
        result: p === 1 ? "The minus sign applies to both out and C." : "",
        description: "C plus in, minus out, minus C."
      };
    case "cancel":
      return {
        question: "Follow both C’s back to the graph.",
        // Receive the two copies at their source. The graph already releases
        // that region as the score hands attention back to the edges.
        overlap: interval(p, 0, .55),
        strips: focus.includes("incoming") ? interval(p, .7, 1) : 0,
        result: p === 1 ? `${fixed(-comparison.change)} m less in ${reading.width} s means a lower average.` : "",
        description: "The same distance is added and subtracted. Only the incoming distance minus the outgoing distance remains."
      };
    default: return undefined;
  }
}
