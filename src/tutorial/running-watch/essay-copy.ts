import { compareWindows, readingAt } from "../ftc-running-watch.ts";
import { displayedBounds, rectangles } from "./essay-strips.ts";
import { score, type minute } from "./score.ts";

const c = compareWindows(score.time, score.width, score.short);
const r = c.original;
const start = readingAt(score.width, score.width);
const n = (v: number) => v.toFixed(2);

// The link belongs to an authored inference. Keep the same complete
// sentence in the unrolled reading, without matching words at runtime.
function claim(before: string, words: string, after: string) {
  return { before, words, after, text: before + words + after };
}
export const claims = {
  minute: claim("On your run, speed varies. Add up the distances in short intervals, each estimated by a narrow rectangle. As the rectangles get thinner, ", "the area under the curve gives the distance", "."),
  shaded: claim("That shaded area is ", "the distance your watch counts", `. You’re at second ${r.end}, so the last minute stretches from second ${r.start} to second ${r.end}.`),
  product: claim("The rectangle is three metres per second high and two seconds wide. Multiply height by width. ", "The seconds cancel", ", leaving six metres."),
  units: claim("The units tell you why this area measures distance. ", "The seconds cancel", " because the width is in seconds and the speed is in metres per second. That leaves metres.")
};

// The unrolled reading and the bracket use the same sentences. Keep
// numerical evidence next to its claim in the absence of the graph.
export const essay = {
  opening: "A minute into your run, you pick up the pace. Over the next ten seconds your speed climbs steadily.",
  puzzle: "Meanwhile, your one-minute average is falling. It keeps falling even after your speed overtakes it.",
  definition: "Your watch divides the distance you ran in the last minute by sixty seconds. The sixty stays the same. So the watch must be counting less distance, even as you keep running forward.",
  rectangle: "On a speed graph, height tells you how fast you ran and width tells you for how long. Multiply them to get distance. At three metres per second for two seconds, the rectangle represents six metres.",
  minute: claims.minute.text,
  shaded: claims.shaded.text,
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
export const areaSteps = ["steady", "product", "units", "bounds", "refine", "finish"] as const;
export type AreaStep = typeof areaSteps[number];
export const unitQuestion = "Why do the seconds cancel?";
export const unitSteps = ["product", "units", "distance"] as const;
export const unitCopy: Record<typeof unitSteps[number], string> = {
  product: "At three metres per second, you cover three metres in one second. The width of the rectangle tells you how many of those one-second trips to count.",
  units: "Two seconds divided by one second gives two. The units cancel because a second divided by a second is one. The number two still matters.",
  distance: "Each second contributes three metres. Together the two seconds account for six metres. That’s what the area of the rectangle measures."
};

export function areaEvidence(step: AreaStep) {
  const count = step === "bounds" ? 4 : step === "refine" ? 128 : undefined;
  if (!count) return "";
  const { lower, upper } = displayedBounds(rectangles(r, count));
  return `With ${count} equal intervals, the distance lies between ${lower} and ${upper} metres.`;
}

export const areaCopy: Record<AreaStep, string> = {
  steady: "At a steady three metres per second, you cover three metres in the first second and another three in the next. Each column represents one of those seconds.",
  product: claims.product.text,
  units: claims.units.text,
  bounds: "Back on your run, imagine holding your slowest speed in each interval. You’d count too little distance. Use your fastest speed and you’d count too much. The dark bands show the gap.",
  refine: "Halve each interval. Now there’s less room for your speed to vary. Both the shaded area and the distance you ran lie between the two estimates. Watch the gap narrow.",
  finish: "Since your speed changes continuously, shorter intervals can make the gap as small as we like. The shaded area and the distance you ran both fit in that gap. They must be equal."
};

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
