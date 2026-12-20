import "./essay.css";
import { mountCinema } from "./cinema.ts";
import { claims, essay, definition, isThought, type Thought } from "./essay-copy.ts";
import { watchAddress } from "./text.ts";
import { putFormula } from "./notation.ts";
import { setText } from "./plate.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import type { WatchFrame } from "./score.ts";
import type { EssayPause } from "./passage.ts";
import type { EssayReading } from "./navigation.ts";

export function linkClaim(p: HTMLElement, key: keyof typeof claims) {
  const { before, words, after } = claims[key];
  const link = p.ownerDocument.createElement("a");
  const area = key === "minute" || key === "shaded";
  link.setAttribute(area ? "data-why-area" : "data-why-seconds", "");
  link.className = "rw-claim";
  link.textContent = words;
  p.replaceChildren(before, link, after);
  return link;
}

function thoughtAt(frame: WatchFrame, pause: EssayPause, pair?: string): Thought {
  if (pause) return pause;
  if (frame.id === "minute" && frame.p === 1) return "shaded";
  if (frame.id === "shared") {
    switch (pair) {
      case "compare": case "distances": return "shared";
      case "difference": return "difference";
      case "restore": return "restore";
      case "common": return "collect";
      default: throw new RunningWatchGap("invalid-score", "Missing comparison in the watch reading.");
    }
  }
  if (isThought(frame.id)) return frame.id;
  throw new RunningWatchGap("unsupported-motion", `No essay at ${frame.id}.`);
}

export function essayPlacement(reading: EssayReading): typeof mountCinema {
  return (pin, lead) => {
    if (reading !== "essay") pin.dataset["placement"] = reading;
    if (reading === "hybrid") {
      const question = pin.ownerDocument.createElement("p");
      question.className = "rw-held-question";
      question.textContent = "Why is my average speed falling?";
      pin.querySelector(".rw-prompts")!.before(question);
    }
    return mountEssay(pin, lead);
  };
}

const mountEssay: typeof mountCinema = (pin, lead) => {
  const cinema = mountCinema(pin, lead);
  pin.dataset["essay"] = "opening";
  const doc = pin.ownerDocument;
  const copy = doc.createElement("div");
  copy.className = "rw-essay-prose";
  const paragraphs = new Map<string, HTMLElement>();
  const entrances = new Map<string, HTMLAnchorElement>();
  for (const [key, text] of Object.entries(essay)) {
    const p = doc.createElement("p");
    p.textContent = text;
    if (!pin.hasAttribute("data-placement") && (key === "minute" || key === "shaded"))
      entrances.set(key, linkClaim(p, key));
    p.setAttribute("aria-hidden", "true");
    paragraphs.set(key, p);
    copy.append(p);
  }
  lead.append(copy);
  const formula = doc.createElement("div");
  formula.className = "rw-quotient";
  putFormula(formula, [{ parts: [definition] }]);
  pin.querySelector(".rw-canvas")!.append(formula);
  const answer = pin.querySelector<HTMLElement>(".rw-answer")!;
  let prior: HTMLElement | undefined;
  return (frame, scales, progress, average, reduced, pause) => {
    const explanation = cinema(frame, scales, progress, average, reduced, pause);
    const key = thoughtAt(frame, pause, pin.dataset["pair"]);
    const active = paragraphs.get(key)!;
    const link = entrances.get(key);
    if (link) link.href = `${watchAddress}&attention=essay&cue=minute&p=${frame.p}#why-area`;
    if (prior !== active) {
      prior?.setAttribute("aria-hidden", "true");
      active.removeAttribute("aria-hidden");
      pin.dataset["essay"] = key;
      prior = active;
    }
    if (pause) {
      setText(answer, "");
      return "";
    }
    return explanation;
  };
};
