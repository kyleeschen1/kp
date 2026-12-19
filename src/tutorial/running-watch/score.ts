import { compareWindows, readingAt, RunningWatchGap } from "../ftc-running-watch.ts";
import { focusRefs, type WatchTarget } from "./attention.ts";

export const score = {
  id: "running-watch", revision: 1, source: "quadratic-run.1",
  title: "Why is my average speed falling when I’m speeding up?",
  time: 70, width: 60, short: 1, long: 10, close: 5
} as const;

export type WatchMotion = "readouts" | "steady" | "area" | "arrive" | "leave" | "gather" |
  "distribute" | "cancel" | "widen" | "narrow" | "bounds" | "rates" | "turn" | "overtake";

export interface Cue {
  readonly id: string;
  readonly question: string;
  readonly copy: string;
  readonly focus: readonly WatchTarget[];
  readonly action?: WatchMotion;
}

export const minute = [
  { id: "opening", question: "Scroll through the next ten seconds.",
    copy: "Follow your speed on the left. What happens to the one-minute average as you pass it?",
    focus: ["speed"], action: "readouts" },
  { id: "puzzle", question: "Look at the average.",
    copy: "You’re running faster than your average. Yet it’s still falling. What else is changing?",
    focus: ["average"] },
  { id: "rectangle", question: "First, put a distance on the graph.",
    copy: "Imagine a steady 3 metres per second. In 2 seconds you’d cover 6 metres. That’s the area of this rectangle.",
    focus: ["window"], action: "steady" },
  { id: "minute", question: "Here’s your actual run.",
    copy: "The height is your speed. The area under the curve from second 10 to 70 is the distance you ran in the last minute.",
    focus: ["window"], action: "area" },
  { id: "in", question: "Go forward one second.",
    copy: "On the right, a little distance comes in. Its width is one second. Its area is how far you run in that second.",
    focus: ["incoming"], action: "arrive" },
  { id: "out", question: "Which second just stopped counting?",
    copy: "Look left. A minute ago you were running at 4.11 m/s. That taller strip slips out. You lose more than you add.",
    focus: ["outgoing"], action: "leave" },
  { id: "shared", question: "Most of the run counts both times.",
    copy: "Call that shared distance C. To find the change in distance, ΔD, subtract the old minute from the new one.",
    focus: ["common"] },
  { id: "collect", question: "Build the two minutes.",
    copy: "The new minute is C plus what comes in. The old minute is what goes out plus that same C.",
    focus: ["common", "incoming", "outgoing"], action: "gather" },
  { id: "subtract", question: "Subtract the whole old minute.",
    copy: "Follow the minus sign. It takes away both the outgoing strip and the distance C.",
    focus: ["remove", "outgoing"], action: "distribute" },
  { id: "cancel", question: "Let the shared distance cancel.",
    copy: "We’ve added C once and taken it away once. Only the two strips decide whether the average rises or falls.",
    focus: ["common"], action: "cancel" },
  { id: "ten", question: "What if you checked ten seconds later?",
    copy: "Start again at second 70. Compare the strips over ten seconds. Are you better off, worse off or back where you started?",
    focus: ["incoming", "outgoing"], action: "widen" },
  { id: "five", question: "Try just five seconds.",
    copy: "Those two strips were mirror images. Checking ten seconds later hid the dip. Shorten both strips and compare again.",
    focus: ["outgoing"], action: "narrow" }
] as const satisfies readonly Cue[];

export const back = [
  { id: "return", question: "Back to second 70. Why is the average falling?",
    copy: "We just found the rate at one moving edge. The watch has two. Call the distance in the last minute D.",
    focus: ["window"] },
  { id: "endpoints", question: "Read the two times on the integral.",
    copy: "Take all the distance up to now. Subtract everything before the start of the minute.",
    focus: ["upper", "lower"], action: "bounds" },
  { id: "minus", question: "What does each edge contribute?",
    copy: "Both times advance one second per second. Each total gives back its speed. The subtraction stays.",
    focus: ["remove"], action: "rates" },
  { id: "predict", question: "When will the average stop falling?",
    copy: "At 70 seconds, you’re losing more than you gain. Dividing by a fixed 60 keeps that direction. Watch the two heights.",
    focus: ["upper", "lower"] },
  { id: "turn", question: "Look for two equal heights.",
    copy: "Follow both ends of the minute. When the speeds match, the watch gains and loses distance at the same rate.",
    focus: ["upper", "lower"], action: "turn" },
  { id: "rise", question: "Keep going.",
    copy: "The right edge overtakes the left. The average starts rising. Its lowest point was at second 75.",
    focus: ["upper"], action: "overtake" }
] as const satisfies readonly Cue[];

export const passages = [
  { id: "watch", title: "Which second are you replacing?", cues: minute },
  { id: "two", title: "Bring back the minute", cues: back }
] as const;
export type Passage = typeof passages[number];
export type CueId = Passage["cues"][number]["id"];
export const allCues = passages.flatMap(p => [...p.cues]);
export const cueById = (id: string) => {
  const cue = allCues.find(c => c.id === id);
  if (!cue) throw new RunningWatchGap("invalid-score", `No watch cue named ${id}.`);
  return cue;
};

export function interpolate(a: number, b: number, p: number) {
  return a + (b - a) * p;
}

export function watchFrame(id: CueId, progress: number) {
  if (!(progress >= 0 && progress <= 1))
    throw new RunningWatchGap("invalid-position", "Choose a position within the current cue.");
  const cue: Cue = cueById(id);
  const p = cue.action ? progress : 1;
  const { time, width, short, long, close } = score;
  const turn = readingAt(time, width).turn;
  const t = id === "opening" ? interpolate(width, time, p)
    : id === "turn" ? interpolate(time, turn, p)
    : id === "rise" ? interpolate(turn, time + long, p) : time;
  const reading = readingAt(t, width);
  const h = id === "ten" ? interpolate(short, long, p)
    : id === "five" ? interpolate(long, close, p) : short;
  const focus: readonly WatchTarget[] = id === "opening" && t >= 65 ? ["average"]
    : id === "cancel" && p >= 0.7 ? ["incoming", "outgoing"] : cue.focus;
  return { id, cue, p, reading, comparison: compareWindows(t, width, h), focus, refs: focus.flatMap(focusRefs) };
}

export type WatchFrame = ReturnType<typeof watchFrame>;
