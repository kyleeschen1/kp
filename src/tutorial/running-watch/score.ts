import { compareWindows, readingAt, RunningWatchGap } from "../ftc-running-watch.ts";
import { focusRefs, type WatchTarget } from "./attention.ts";

export const score = {
  id: "running-watch", revision: 1, source: "quadratic-run.1",
  title: "Why is my average speed falling when I’m speeding up?",
  time: 70, width: 60, short: 1, long: 10, close: 5,
  transfer: {
    width: 30,
    question: "Another watch remembers just thirty seconds. At second 70, is its average rising or falling?"
  }
} as const;

export type WatchMotion = "readouts" | "steady" | "area" | "arrive" | "leave" | "gather" |
  "accumulate" | "add" | "enlarge" | "level" | "divide" | "write" | "secant" | "shorten" | "approach" | "recover" |
  "distribute" | "cancel" | "widen" | "narrow" | "bounds" | "rates" | "turn" | "overtake" | "setting";

export interface Cue {
  readonly id: string;
  readonly question: string;
  readonly copy: string;
  readonly focus: readonly WatchTarget[];
  readonly action?: WatchMotion;
}

const firstSecond = compareWindows(score.time, score.width, score.short);
const distanceLost = (-firstSecond.change).toFixed(2);
const losingRate = (-firstSecond.original.distanceRate).toFixed(2);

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
    copy: `Look left. A minute ago you were running at ${firstSecond.original.earlier.toFixed(2)} m/s. That taller strip slips out. You lose more than you add.`,
    focus: ["outgoing"], action: "leave" },
  { id: "shared", question: "Most of the run counts both times.",
    copy: "Call the distance in a minute D and the part they share C. The change, ΔD, is the new distance minus the old.",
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

export const one = [
  { id: "total", question: "How far have you run since the start?",
    copy: "Call the time now x. The area up to x is your total distance, F(x). As we count it, s runs through the past and v(s) gives your speed then.",
    focus: ["upper"], action: "accumulate" },
  { id: "increment", question: "Give yourself five more seconds.",
    copy: "Call that extra time h. Your total goes from F(x) to F(x + h). The difference, ΔF, is just the little strip on the right.",
    focus: ["strip"], action: "add" },
  { id: "zoom", question: "Look closely at the top of the strip.",
    copy: "The strip gets taller as you speed up. How fast would a steady runner have to go to cover exactly the same distance?",
    focus: ["strip", "width"], action: "enlarge" },
  { id: "level", question: "Level the top without losing any area.",
    copy: "Let the high side fill the low side. Keep the original curve in sight. Same distance, same time, now at a steady speed.",
    focus: ["height"], action: "level" },
  { id: "divide", question: "How high is that rectangle?",
    copy: "Its area is ΔF. Its width is h. Divide the distance by the time and you get the height, your average speed.",
    focus: ["width", "height"], action: "divide" },
  { id: "quotient", question: "Write out the distance you gained.",
    copy: "ΔF stands for the new total minus the old one. The rectangle keeps the same height while we change how we write it.",
    focus: ["height"], action: "write" },
  { id: "secant", question: "Now look at distance instead of speed.",
    copy: "Keep the same two times. Below, join the two distances. The line rises by ΔF over a time h. Its slope is the average speed.",
    focus: ["height", "width"], action: "secant" },
  { id: "narrow", question: "Bring five seconds down to one.",
    copy: "An average can’t be below the slowest speed or above the fastest. Watch those two bounds close in on the height.",
    focus: ["height"], action: "shorten" },
  { id: "limit", question: "What happens as the time gets tiny?",
    copy: "Your speed changes continuously. On a short enough strip, every speed is close to the one at x. The average must be close too.",
    focus: ["limit", "upper"], action: "approach" },
  { id: "derivative", question: "The two points have become one.",
    copy: "The line joining them was a secant. Its limiting position is the tangent. We call this limiting slope the derivative of F at x.",
    focus: ["limit"], action: "recover" }
] as const satisfies readonly Cue[];

const other = readingAt(score.time, score.transfer.width);
export const back = [
  { id: "return", question: "Back to second 70. Why is the average falling?",
    copy: "We just found the rate at one moving edge. The watch has two. Call the distance in the last minute D.",
    focus: ["window"] },
  { id: "endpoints", question: "Read the two times on the integral.",
    copy: "Take all the distance up to now. Subtract everything before the start of the minute.",
    focus: ["upper", "lower"], action: "bounds" },
  { id: "minus", question: "What does each edge contribute?",
    copy: "Both edges advance one second per second. Each F′ gives back the speed at its own edge. Watch the right, then the left.",
    focus: ["remove"], action: "rates" },
  { id: "predict", question: "When will the average stop falling?",
    copy: `The minute loses ${distanceLost} m over a whole second. Right now it’s losing ${losingRate} m/s. Dividing by 60 keeps that sign. What would make the loss stop?`,
    focus: ["upper", "lower"] },
  { id: "turn", question: "Follow the next few seconds.",
    copy: "Look for two equal heights. When the speeds match, the watch gains and loses distance at the same rate.",
    focus: ["upper", "lower"], action: "turn" },
  { id: "rise", question: "Keep going.",
    copy: "The right edge overtakes the left. The average starts rising. Its lowest point was at second 75.",
    focus: ["upper"], action: "overtake" },
  { id: "teacher", question: score.transfer.question,
    copy: "It’s the same run. The graph shows the original minute. Point to the evidence for your prediction before you scroll.",
    focus: [] },
  { id: "setting", question: "Change just the watch.",
    copy: "Keep the clock at second 70. Slide the start of the interval to its new position. Then compare the two heights.",
    focus: [], action: "setting" },
  { id: "explain", question: "Same runner, different answer.",
    copy: `The ${other.width}-second average is ${other.trend}. This time it’s the speed at second ${other.start} that matters. Both watches see the same speed now.`,
    focus: ["upper", "lower"] }
] as const satisfies readonly Cue[];

export const passages = [
  { id: "watch", title: "Which second are you replacing?", cues: minute },
  { id: "one", title: "How does an area give back a speed?", cues: one },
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

// The substitution and the corresponding plotted height use one clock.
// Local positions follow the handoff from adding all three primes.
export const rateStops = { differentiated: .42, right: .24, left: .61 } as const;
export function rateAt(p: number) {
  const { differentiated, right, left } = rateStops;
  const part = p < differentiated ? "primes" : "rates";
  const fraction = part === "primes" ? p / differentiated : (p - differentiated) / (1 - differentiated);
  const now = part === "rates" && fraction >= right;
  const then = part === "rates" && fraction >= left;
  return { part, fraction, now, then } as const;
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
  const switching = id === "teacher" || id === "setting" && p < 1;
  const transfer = id === "explain" || id === "setting" && !switching;
  // Only the illustration interpolates. No trend or average belongs to a
  // setting that changes during the comparison.
  const reading = readingAt(t, transfer ? score.transfer.width : width);
  const illustration = switching ? {
    start: interpolate(time - width, time - score.transfer.width, id === "teacher" ? 0 : p), end: time
  } : undefined;
  const h = id === "ten" ? interpolate(short, long, p)
    : id === "five" ? interpolate(long, close, p) : short;
  const focus: readonly WatchTarget[] = transfer ? ["upper", "lower"] : id === "opening" && t >= 65 ? ["average"]
    : id === "cancel" && p >= 0.7 ? ["incoming", "outgoing"]
    : id === "minus" ? rateAt(p).then ? ["remove"] : rateAt(p).now ? ["upper"] : ["upper", "lower"]
    : id === "endpoints" ? [p < .56 ? "upper" : "lower"] : cue.focus;
  return { id, cue, p, reading, illustration, comparison: compareWindows(t, reading.width, h),
    focus, refs: focus.flatMap(focusRefs) };
}

export type WatchFrame = ReturnType<typeof watchFrame>;
