import { AlgebraGap, opening, sections, type LessonCue } from "./score.ts";
import type { Place } from "./clock.ts";

// A cell names a particular explanation. Its equation comes from that
// occurrence, even when the same ink appears again later in the argument.
type Cell = { id: string; note?: string; result?: boolean };
const pairs: readonly [string, Cell, Cell, string?][] = [
  ["Original equation", { id: "factor" }, { id: "power" }],
  ["After subtracting 3", { id: "twice", result: true }, { id: "sixteen", result: true }, "First step"],
  ["What is x?",
    { id: "original", note: "A factor. We multiply x by 2." },
    { id: "power", note: "An exponent. We raise the base 2 to the power x." }],
  ["We can divide both sides by 2",
    { id: "eight", result: true, note: "Division undoes the doubling. Now x stands alone." },
    { id: "smaller", result: true, note: "Division removes one factor of 2. The exponent still contains x." }, "Next step"],
  ["What isolates x?",
    { id: "divide", note: "Divide by 2." },
    { id: "log", note: "Take the logarithm to base 2." }]
];

export function lessonReference(score: readonly LessonCue[], entry: Place, currentPlace: Place = entry) {
  const groups: { title: string; steps: LessonCue[] }[] = [{ title: opening, steps: [] }];
  const ids = new Map<string, number>();
  for (const [index, step] of score.entries()) {
    if (ids.has(step.id) || !step.label.trim())
      throw new AlgebraGap("invalid-score", "Each lesson step needs a unique address and a label.");
    ids.set(step.id, index);
    if (step.section) groups.push({ title: sections[step.section].title, steps: [] });
    groups.at(-1)!.steps.push(step);
  }
  if (groups.some(g => !g.steps.length) ||
      groups.slice(1).map(g => g.steps[0]!.section).join() !== "compare,exponent,practice")
    throw new AlgebraGap("invalid-score", "The algebra reference needs the four lesson sections in order.");

  function index(id: string) {
    const at = ids.get(id);
    if (at === undefined) throw new AlgebraGap("missing-target", "Missing lesson step " + id);
    return at;
  }
  const step = score[index(currentPlace.cue)]!;
  const boundary = index(entry.cue);
  const last = boundary - Number(!!score[boundary]!.action && entry.p < 1);
  const established = score[last];
  if (!established) throw new AlgebraGap("invalid-score", "The first equation must be readable.");
  function resolve(cell: Cell, side: number) {
    const cue = score[index(cell.id)]!;
    if (!groups[side]!.steps.includes(cue))
      throw new AlgebraGap("invalid-score", "A comparison points outside its worked example.");
    if (cell.result && !cue.action)
      throw new AlgebraGap("invalid-score", "A result link needs an operation to complete.");
    return { ...cell, cue, title: groups[side]!.title };
  }
  return {
    groups, step, established,
    pairs: pairs.map(([heading, left, right, preview]) => ({
      heading, preview, cells: [resolve(left, 0), resolve(right, 2)]
    })),
    known(cue: LessonCue) { return index(cue.id) <= last; },
    started(cue: LessonCue) { return index(cue.id) <= boundary; }
  };
}
