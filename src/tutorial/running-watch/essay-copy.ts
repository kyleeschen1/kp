import { compareWindows, readingAt } from "../ftc-running-watch.ts";
import { score, type minute } from "./score.ts";

const c = compareWindows(score.time, score.width, score.short);
const r = c.original;
const start = readingAt(score.width, score.width);
const n = (v: number) => v.toFixed(2);

// The unrolled reading and the bracket use the same sentences. Keep
// numerical evidence next to its claim in the absence of the graph.
export const essay = {
  opening: "A minute into your run, you pick up the pace. Over the next ten seconds your speed climbs steadily.",
  puzzle: "Meanwhile, your one-minute average is falling. It keeps falling even after your speed overtakes it.",
  definition: "Your watch divides the distance you ran in the last minute by sixty seconds. The sixty stays the same. So the watch must be counting less distance, even as you keep running forward.",
  rectangle: "On a speed graph, height tells you how fast you ran and width tells you for how long. Multiply them to get distance. At three metres per second for two seconds, the rectangle represents six metres.",
  minute: "On your run, speed varies. Over a brief interval, speed times time gives a close estimate of distance. Add up those narrow rectangles. As they get thinner, the sum approaches the area under the curve.",
  shaded: `That shaded area is the distance your watch counts. You’re at second ${r.end}, so the last minute stretches from second ${r.start} to second ${r.end}.`,
  in: `Let one more second pass. The watch gains the distance you run from second ${r.end} to ${c.next.end}. That’s the narrow strip on the right.`,
  out: `But the watch still remembers just sixty seconds. To make room for the new second, it drops the oldest one, from second ${r.start} to ${c.next.start}.`,
  shared: "Each strip is one second wide. Put them side by side. In which second did you cover more ground?",
  difference: "You gave up more than you gained. Call the distance in the last minute D. Its change, ΔD, is what came in minus what went out.",
  restore: `You ran forward the whole time. Yet the watch now counts ${Math.round(-c.change * 100)} centimetres less distance in the same sixty seconds, so its average falls.`,
  collect: "The other fifty-nine seconds count both times. Call the distance you ran in those seconds C. You can see it in both totals.",
  subtract: "To find the change, take the new total and subtract the entire old one. That means subtracting both the outgoing strip and C.",
  cancel: "We counted C once and took it away once. These two copies cancel, leaving just the two strips we compared.",
  recall: "Now the two readings make sense together. You’re faster than you were a moment ago, but still slower than you were a minute ago.",
  ten: "The watch lost ground over one second. What would you see if you waited ten seconds before checking again?",
  five: "Over ten seconds the two strips are mirror images. Equal areas bring the average back to its starting value. Look halfway through those ten seconds instead."
} satisfies Record<typeof minute[number]["id"], string> & Record<"definition" | "shaded" | "difference" | "restore" | "recall", string>;
export type Thought = keyof typeof essay;
export function isThought(id: string): id is Thought {
  return Object.hasOwn(essay, id);
}

export const definition = `\\text{average speed}=\\frac{\\text{distance}}{${r.width}\\,\\mathrm{s}}`;
export const storyEvidence: Partial<Record<Thought, string>> = {
  opening: `Your speed rises from ${n(start.now)} to ${n(r.now)} m/s.`,
  puzzle: `The average falls from ${n(start.mean)} to ${n(r.mean)} m/s.`,
  shaded: `The watch counts ${n(r.distance)} metres in those sixty seconds.`,
  shared: `The outgoing strip represents ${n(c.outgoing.area)} metres. The incoming strip represents ${n(c.incoming.area)} metres.`,
  restore: `The average goes from ${n(r.mean)} to ${n(c.next.mean)} m/s.`,
  five: `After five seconds the average is ${n(compareWindows(r.end, r.width, score.close).next.mean)} m/s.`
};
