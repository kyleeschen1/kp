import { renderKpFocusDeckAnnotation } from "../focus-deck-annotation.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { fixed, type Plot } from "./plot.ts";
import { interval } from "./cancellation.ts";
import { cueById, score, type CueId, type WatchFrame } from "./score.ts";
import type { WatchTarget } from "./attention.ts";

const sharedSeconds = score.width - score.short;

// Retain the previous statement even on a cold seek or in reverse.
const thoughts = {
  shared: { before: "Find ", phrase: "the shared distance", after: ".", target: "common" },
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
  const compareEdges = id === "cancel" && focus.includes("incoming") && focus.includes("outgoing");
  if (!focus.includes(thought.target) && !compareEdges)
    throw new RunningWatchGap("missing-target", `The reading lost its reference at ${id}.`);
  const pointing = interval(reading, .42, .94);
  const edges = compareEdges ? interval(p, .7, 1) : 0;
  // The copies meet by .62. Let the reader see them together before
  // moving on to the two pieces that survive the subtraction.
  const closing = compareEdges && p >= .8;
  return {
    ...(closing ? { before: "Only ", phrase: "the edges", after: " change.", target: "edges" } : thought),
    previous: closing ? sentence("cancel") : previous,
    pointing: closing ? interval(p, .88, 1) : pointing, edges,
    arrival: closing ? interval(p, .8, .91) : interval(reading, 0, .34),
    // Keep the old group together until its plus becomes a minus.
    group: id === "subtract" ? pointing * (1 - interval(p, .22, .4)) : 0,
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
export function cancellationGuide({ id, p, reading, comparison, focus }: WatchFrame, compact = false): Guidance | undefined {
  switch (id) {
    case "shared": {
      const start = comparison.next.start;
      return {
        question: "What do the two minutes share?",
        ...(compact ? {} : { detail: `C is how far you ran in the ${sharedSeconds} seconds they share.` }),
        overlap: 1, strips: 0,
        result: compact ? `C is the distance in the ${sharedSeconds} seconds they share.` : "",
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
        result: p === 1 ? (compact ? "We add C once and subtract it once." : "The minus sign applies to both out and C.") : "",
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
