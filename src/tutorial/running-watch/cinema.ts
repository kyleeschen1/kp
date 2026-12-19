import "./cinema.css";
import { renderKpFocusDeckAnnotation } from "../focus-deck-annotation.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { interval } from "./cancellation.ts";
import { compareStrips } from "./cinema-pair.ts";
import type { EssayPause } from "./passage.ts";
import { cancellationGuide } from "./guidance.ts";
import type { Scales } from "./minute-graph.ts";
import { putFormula, transitions } from "./notation.ts";
import { setText } from "./plate.ts";
import { amount, fixed, seconds } from "./plot.ts";
import { interpolate, score, type WatchFrame } from "./score.ts";

const commonThought = `Both minutes count the same ${score.width - score.short} seconds.`;
const thoughts: Partial<Record<WatchFrame["id"], string>> = {
  opening: "You’re speeding up.",
  puzzle: "Why is your one-minute average still falling?",
  rectangle: "At 3 metres a second, how far do you go in two seconds?",
  minute: "Shade one minute. Its area is the distance you ran.",
  in: "One new second joins the minute.",
  out: "One old second drops out.",
  collect: commonThought,
  subtract: "Subtract everything in the old minute.",
  cancel: "The two copies of C cancel.",
  ten: "What if you waited ten seconds?",
  five: "Ten seconds hid the dip. Try five."
};
const pairThoughts = {
  compare: "In which second did you run farther?",
  distances: "In which second did you run farther?",
  difference: "You give up more than you gain.",
  restore: "You’re speeding up, but you were faster a minute ago.",
  common: commonThought
};

function comparisonAnswer(frame: WatchFrame, step: keyof typeof pairThoughts) {
  const { reading, comparison: c } = frame;
  switch (step) {
    case "compare": case "distances": return "";
    case "difference": return `${fixed(c.incoming.area)} m − ${fixed(c.outgoing.area)} m = ${amount(c.change)} m`;
    case "restore": return `Average speed  ${fixed(reading.mean)} → ${fixed(c.next.mean)} m/s`;
    case "common": return "C is the distance you ran in those seconds.";
  }
}

export function mountCinema(pin: HTMLElement, lead: HTMLElement) {
  pin.setAttribute("data-cinema", "");
  const title = lead.querySelector("h3")!;
  const canvas = pin.querySelector<HTMLElement>(".rw-canvas")!;
  const answer = canvas.querySelector<HTMLElement>(".rw-answer")!;
  const film = pin.ownerDocument.createElement("div");
  film.className = "rw-film kp-annotation-plane";
  const baseline = pin.ownerDocument.createElement("div");
  baseline.className = "rw-film-line";
  const formula = pin.ownerDocument.createElement("div");
  putFormula(formula, transitions.cancel[1]);
  for (const part of formula.querySelectorAll<HTMLElement>("[data-kp-semantic-entity-id]"))
    part.dataset["mark"] = part.dataset["kpSemanticEntityId"]!;
  film.append(baseline, formula);
  canvas.append(film);

  function label(id: string) {
    film.insertAdjacentHTML("beforeend", renderKpFocusDeckAnnotation({ entityId: id, text: id, role: "support" }));
    const node = film.querySelector<HTMLElement>(`[data-kp-focus-deck-annotation="${id}"]`)!;
    node.dataset["mark"] = id;
    return (value?: string, x = 0, y = 0) => {
      node.hidden = !value;
      if (!value) return;
      setText(node, value);
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
    };
  }
  const now = label("right-value"), mean = label("mean-value"), averageName = label("mean");
  const old = label("out"), added = label("in");
  const oldDistance = label("annotation-out"), newDistance = label("annotation-in");

  return (frame: WatchFrame, scales: Scales, progress: number, average: number, reduced: boolean, pause?: EssayPause) => {
    const { id, reading: r, comparison: c, p } = frame;
    const thought = thoughts[id];
    if (id !== "shared" && !thought)
      throw new RunningWatchGap("unsupported-motion", `No watch comparison at ${id}.`);
    const pair = id === "shared" ? compareStrips(scales, c, progress, reduced) : undefined;
    const step = pair?.step;
    if (step) pin.dataset["pair"] = step;
    else delete pin.dataset["pair"];
    const guide = cancellationGuide(frame, true);
    const result = step ? comparisonAnswer(frame, step)
      : id === "opening" || id === "puzzle" || id === "in" || id === "out" || (id === "minute" && p < 1) ? ""
      : id === "collect" ? (p === 1 ? "Change in distance = new minute − old minute" : comparisonAnswer(frame, "common"))
      : guide?.result ?? answer.textContent;
    if (step) setText(title, pairThoughts[step]);
    else if (id === "cancel" && p === 1) setText(title, "Only the two edges change.");
    else if (thought) setText(title, thought);
    setText(answer, result ?? "");

    const { opening, curve: g } = scales;
    const both = id === "puzzle" || pause === "recall";
    const showingSpeed = id === "opening" || both;
    const x = Math.max(68, Math.min(scales.w - 68, opening.x(r.end)));
    now(showingSpeed ? `Now  ${fixed(r.now)} m/s` : undefined, x, opening.y(r.now) - 21);
    // A label riding the dot would hide the crossing. Name the trace at
    // its start and reveal the final reading only when the dot arrives.
    averageName(both ? "Average" : undefined, opening.x(score.width) + 30,
      opening.y(opening.graph.yDomain[1]));
    mean(both && average === 1 ? `${fixed(r.mean)} m/s` : undefined, x, opening.y(r.mean) + 23);
    formula.hidden = step !== "difference";
    baseline.hidden = !pair || !pair.travel;
    const peer = pair && pair.travel === 1;
    const measured = step === "distances" || step === "difference";
    const out = id === "out" || id === "shared" && step !== "common";
    const incoming = out || id === "in";
    const position = (value: number) => interpolate(g.y(value) - 26, g.y(2.1), pair?.travel ?? 0);
    const left = pair?.leaving.center ?? g.x(r.start + score.short / 2);
    const right = pair?.entering.center ?? g.x(r.end + score.short / 2);
    old(out ? "Out" : undefined, left, position(c.outgoing.v0));
    added(incoming ? "In" : undefined, right, position(c.incoming.v1));
    oldDistance(measured ? `${fixed(c.outgoing.area)} m` : undefined, left, g.y(2.1) + 23);
    newDistance(measured ? `${fixed(c.incoming.area)} m` : undefined, right, g.y(2.1) + 23);
    if (pair) {
      canvas.style.setProperty("--rw-leaving", pair.leaving.transform);
      canvas.style.setProperty("--rw-entering", pair.entering.transform);
      canvas.style.setProperty("--rw-context", String(1 - interval(pair.travel, 0, .65)));
      baseline.style.cssText = `top:${pair.base}px; left:${pair.leaving.left - 12}px; width:${pair.entering.right - pair.leaving.left + 24}px; opacity:${pair.travel}`;
    }
    const dim = id === "collect" ? interval(p, .3, .95) : id === "subtract" ? 1
      : id === "cancel" ? 1 - interval(p, 0, .48) : 0;
    canvas.style.setProperty("--rw-graph", String(1 - .76 * dim));

    // Describe the comparison only once it has actually arrived. The
    // graphic and live text otherwise give the answer at different times.
    if (step === "compare") return peer ? "The outgoing second is taller. Both strips are one second wide." : "";
    if (step === "distances") return `${fixed(c.outgoing.area)} metres out. ${fixed(c.incoming.area)} metres in.`;
    if (id === "opening") return `You reach ${fixed(r.now)} metres per second.`;
    if (id === "puzzle") return `Your average has dropped to ${fixed(r.mean)} metres per second.`;
    if (id === "in" || id === "out") return `The ${id === "in" ? "right" : "left"} strip spans ${seconds(c.h)} second.`;
    return [guide && id !== "shared" ? guide.description : "", result].filter(Boolean).join(" ");
  };
}
