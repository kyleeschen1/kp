import { interval } from "./cancellation.ts";
import type { returnThought } from "./guidance.ts";
import type { WatchFrame } from "./score.ts";

export type Thought = ReturnType<typeof returnThought>;

// These are relationships to follow in this particular explanation. The
// stage decides where their light falls, using the same objects as the ink.
export function watchLights({ id, p }: WatchFrame, thought: Thought, release: number) {
  if (id === "out" && release > 0) return {
    house: interval(release, 0, 1), heading: 0, phrase: 0, pair: 0,
    area: 0, group: 0, equation: 0, edges: 0, answer: 1 - interval(release, .5, 1)
  };
  if (!thought) return;
  const { pointing, arrival, area, edges, target } = thought;
  const settled = id !== "shared" && p === 1;
  const gathering = id === "collect";
  const canceling = id === "cancel";
  const closing = target === "edges";
  // The entire signed group stays together as the parentheses dissolve.
  // Each C gets its own light during the split and the return.
  const group = id === "subtract" ? pointing * (1 - interval(p, .55, .96)) : 0;
  const pair = gathering ? pointing * (1 - interval(p, .72, 1))
    : canceling && !closing ? pointing * (1 - interval(p, .43, .8)) : 0;
  const equation = gathering ? interval(p, .72, 1)
    : id === "subtract" ? interval(p, .48, .94)
    : closing ? edges * pointing * .45 : 0;
  return {
    house: canceling ? 1 - interval(release, 0, .87) : 1,
    heading: 1 - .91 * pointing,
    phrase: arrival * (id === "shared" ? .7 : 1 - interval(p, 0, .28)) * pointing,
    group, pair, area, equation, edges: closing ? edges * pointing : 0,
    answer: id === "shared" ? .55 * pointing : settled ? .48 + .52 * interval(release, 0, .4) : 0
  };
}
