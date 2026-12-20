import { renderLatexToHtml } from "../../rendering/katex-adapter.ts";
import { compareWindows, readingAt, runStrip } from "../ftc-running-watch.ts";
import { transitions, type NotationStep } from "./notation.ts";
import { score, type Passage } from "./score.ts";

export const textAddress = "?view=ftc-tutorial&lesson=running-watch&mode=text";
export const watchAddress = "?view=ftc-tutorial&lesson=running-watch";
const math = (s: string) => renderLatexToHtml(s, { output: "htmlAndMathml", throwOnError: true });
const n = (value: number) => value.toFixed(2);

function formula(step: NotationStep, end: 0 | 1 = 1) {
  const pose = transitions[step][end];
  return math(pose.find(e => !e.at)!.parts.map(segment => typeof segment === "string" ? segment : segment[1]).join(""));
}

/** The print and screen-reader reading shares the score's actual endpoints
 * and the checked run. It requires neither graph layout nor a scroll clock. */
export function textPassage(passage: Passage, story?: typeof import("./essay-copy.ts")) {
  const { time, width, short, long, close } = score;
  const c = compareWindows(time, width, short);
  const r = c.original, a = readingAt(width, width), turn = readingAt(r.turn, width);
  const ten = compareWindows(time, width, long), five = compareWindows(time, width, close);
  const strip = runStrip(time, close), thin = runStrip(time, short);
  const section = (body: string) => `<section class="rw-prose"><h2>${passage.title}</h2>${body}</section>`;
  if (story && passage.id === "watch") {
    const symbols: Partial<Record<keyof typeof story.essay, string>> = {
      definition: math(story.definition), difference: formula("cancel"),
      collect: formula("gather"), subtract: formula("distribute"), cancel: formula("cancel")
    };
    const seconds = `<details class="rw-area-note"><summary>${story.unitQuestion}</summary>
      ${story.unitSteps.map(step => `<p>${story.unitCopy[step]}</p>`).join("")}</details>`;
    const area = `<details class="rw-area-note"><summary>Why area?</summary>
      ${story.areaSteps.map(step => `<p>${story.areaCopy[step]} ${story.areaEvidence(step)}</p>${step === "product" ? formula("measure") + seconds : ""}`).join("")}
      <p>The distance in this minute is about ${n(r.distance)} metres.</p></details>`;
    return section(Object.keys(story.essay).filter(story.isThought).map(key =>
      `<p>${story.essay[key]} ${story.storyEvidence[key] ?? ""}</p>${symbols[key] ?? ""}${key === "shaded" ? area : ""}`
    ).join(""));
  }
  switch (passage.id) {
    case "watch": return section(`
      <p>At ${width} seconds you’re doing ${n(a.now)} metres per second. Your average is ${n(a.mean)}. Ten seconds later you’re up to ${n(r.now)}, but the average is down to ${n(r.mean)}.</p>
      <p>To get an average speed, divide the distance by the time. On a graph of speed against time, a steady 3 metres per second for 2 seconds makes a rectangle with area 6 metres. With a changing speed, count the whole area under the curve.</p>
      <p>The last minute includes ${n(r.distance)} metres between seconds ${r.start} and ${time}. A second later it runs from ${c.next.start} to ${c.next.end}. You gain ${n(c.incoming.area)} metres but lose ${n(c.outgoing.area)}. Both distances are positive. The watch now counts ${n(-c.change)} metres less.</p>
      <p>Call the distance in a minute D. The difference ΔD is the new minute minus the old. The middle distance C counts in both.</p>
      ${formula("gather")}${formula("distribute")}${formula("cancel")}
      <p>Start again at ${time}. Over ten seconds the incoming and outgoing strips are mirror images. Each has area ${n(ten.outgoing.area)} metres. Look just five seconds ahead and you gain ${n(five.incoming.area)} metres but lose ${n(five.outgoing.area)}.</p>`);
    case "one": return section(`
      <p>Let x be the time now, ${time} seconds. Let F(x) be the distance since the start. The letter s runs through the times up to x and v(s) is the speed at each of those times.</p>
      ${formula("add", 0)}
      <p>Advance by h seconds. The shared history drops out of the difference between the two totals, leaving a narrow strip.</p>
      ${formula("add")}
      <p>Level its top. Keep its full area of ${n(strip.area)} metres and its width of ${close} seconds. The rectangle’s height is ${n(strip.mean)} metres per second. That’s how fast a steady runner would have to go.</p>
      ${formula("divide")}${formula("write")}
      <p>Plot distance against time. Joining the two totals gives a line called a secant. It rises by ΔF over a run of h, so its slope is exactly that average speed.</p>
      <p>Shorten the interval to one second. The average ${n(thin.mean)} lies between the slowest speed ${n(thin.lowerHeight)} and the fastest ${n(thin.upperHeight)} metres per second. Keep shortening it. By continuity both bounds approach the speed at x, so the average does too.</p>
      ${formula("approach")}
      <p>The secant approaches the tangent. Its limiting slope is the rate of change of distance, the derivative of F.</p>
      ${formula("recover")}`);
    case "two": {
      const other = readingAt(time, score.transfer.width);
      return section(`
      <p>Back to ${time} seconds. Subtract the total before the last minute from the total so far.</p>
      ${formula("bounds", 0)}${formula("bounds")}
      <p>Now ask how fast the difference changes. Both edges advance one second per second. Each total gives back the speed at its own edge.</p>
      ${formula("primes")}${formula("rates")}
      <p>The minus inside the parentheses finds second ${r.start}. The other minus takes away the speed there, ${n(r.earlier)}, from the speed now, ${n(r.now)}. So D is falling by ${n(-r.distanceRate)} metres per second. The average has the same direction because we divide by a fixed ${width} seconds.</p>
      <p>At ${r.turn} seconds, both speeds reach ${n(turn.now)}. Then the incoming speed overtakes the departing speed. The average reaches a minimum of ${n(turn.mean)} and rises back to ${n(ten.next.mean)} at ${ten.next.end} seconds.</p>
      <h2>${score.transfer.question}</h2>
      <details><summary>Check your prediction</summary><p>The numbers to compare are ${n(other.now)} m/s at ${time} seconds and ${n(other.earlier)} m/s at ${other.start} seconds. This average is ${other.trend}.</p>${formula("transfer")}</details>`);
    }
  }
}

export function teacherNotes() {
  return `<details class="rw-notes"><summary>Check the numbers</summary>
    <p>This simulated run lasts 90 seconds. Time is measured in seconds and speed in metres per second. The watch uses the exact curve, rounding only the displayed numbers.</p>
    ${math("v(s)=\\frac{11}{4}+\\frac{(s-45)^2}{900}")}
    <p>A fixed window of W seconds counts the distance between the two edges, then divides by W. Call that average M.</p>
    ${math("M(t)=\\frac{F(t)-F(t-W)}{W}")}
    ${math("M'(t)=\\frac{v(t)-v(t-W)}{W}")}
    <p>At 70 seconds on the minute watch, the difference between the speeds is −2/3 m/s. The average is changing at −1/90 m/s².</p>
  </details>`;
}
