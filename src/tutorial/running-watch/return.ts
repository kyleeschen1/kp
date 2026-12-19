import { returnThought } from "./guidance.ts";
import type { WatchFrame } from "./score.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";

// A local comparison on the existing bracket. Leave the measured native
// glyphs alone and direct their surroundings from the same document clock.
export function mountReturn(pin: HTMLElement, lead: HTMLElement) {
  pin.dataset["return"] = "";
  const doc = pin.ownerDocument;
  const heading = lead.querySelector("h3")!;
  const history = doc.createElement("div");
  history.className = "rw-previous";
  history.setAttribute("aria-hidden", "true");
  lead.prepend(history);
  const phrase = doc.createElement("span");
  let prior: WatchFrame | undefined;
  let thought: ReturnType<typeof returnThought>;
  let position = -1;
  function render(frame: WatchFrame, reading: number, changed: boolean) {
    if (prior === frame && position === reading && !changed) return thought;
    prior = frame;
    position = reading;
    thought = returnThought(frame, reading);
    if (!thought) return;
    if (changed || phrase.dataset["reference"] !== thought.target) {
      history.textContent = thought.previous;
      phrase.textContent = thought.phrase;
      phrase.dataset["reference"] = thought.target;
      heading.replaceChildren(thought.before, phrase, thought.after);
      pin.toggleAttribute("data-edges", thought.target === "edges");
    }
    const { pointing, area, arrival, edges, group } = thought;
    pin.style.setProperty("--rw-rise", String(arrival));
    pin.style.setProperty("--rw-point", String(pointing));
    pin.style.setProperty("--rw-area", String(area));
    pin.style.setProperty("--rw-edges", String(edges));
    pin.style.setProperty("--rw-group", String(group));
    return thought;
  }
  // One band around the signed group. Never wrap, move or add another
  // owner to the measured native formula. Re-read only on layout changes.
  render.measure = () => {
    const scene = pin.querySelector<HTMLElement>('[data-step="distribute"]');
    const term = (id: string) => scene?.querySelector(
      `[data-endpoint="source"] [data-kp-semantic-entity-id="${id}"]`)?.getBoundingClientRect();
    const minus = term("subtract"), end = term("close-old");
    if (!scene || !minus || !end || end.right <= minus.left)
      throw new RunningWatchGap("missing-target", "The old minute needs its minus and closing parenthesis.");
    const box = scene.getBoundingClientRect();
    scene.style.setProperty("--rw-old-left", `${minus.left - box.left}px`);
    scene.style.setProperty("--rw-old-width", `${end.right - minus.left}px`);
  };
  return render;
}
