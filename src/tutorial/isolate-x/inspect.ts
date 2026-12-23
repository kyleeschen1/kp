import { renderLatexToHtml } from "../../rendering/katex-adapter.ts";
import type { retainedCards } from "../reading-cards/stack.ts";
import { lessonClock } from "./clock.ts";
import { mountEquations } from "./notation.ts";
import { latex } from "./score.ts";
import { type logReading, meanings, symbolAnchor, type Point } from "./pointing.ts";
import "./inspect.css";

export function mountInspection(pin: HTMLElement, signal: AbortSignal, media: MediaQueryList,
  scene: ReturnType<typeof logReading>, cards: ReturnType<typeof retainedCards>, fail: (cause: unknown) => void,
  context?: { question: string; copy: string }) {
  const doc = pin.ownerDocument, win = doc.defaultView!;
  const paper = doc.createElement("div");
  paper.className = "rw-group";
  paper.dataset["sheet"] = "symbol";
  paper.hidden = true;
  paper.inert = true;
  paper.innerHTML = `<div class="rw-prompts"><h2 id="ix-term"></h2><p id="ix-meaning"></p></div>
    <button class="rw-card-close" data-study-return aria-label="Close and return to the equation"
      aria-describedby="ix-term ix-meaning">×</button>
    <div class="rw-stage" data-equation-only aria-hidden="true"><div class="rw-notation"></div></div>
    <button class="ix-follow"></button>
    <span class="rw-audible" role="status"></span>`;
  pin.append(paper);
  const title = paper.querySelector("h2")!, copy = paper.querySelector("p")!;
  const status = paper.querySelector("span")!, close = paper.querySelector("button")!;
  const follow = paper.querySelector<HTMLButtonElement>(".ix-follow")!;
  // Leave the suspended equation untouched. Only the single log transition
  // needs a second surface, created on first expansion and reused on return.
  function mountTrace() {
    const clock = lessonClock([{ id: "power", line: scene.before.line, copy: scene.before.copy }, scene.step], win.innerHeight);
    const trace = mountEquations(paper.querySelector(".rw-notation")!, clock);
    signal.addEventListener("abort", () => trace.dispose(), { once: true });
    return trace;
  }
  let trace: ReturnType<typeof mountTrace> | undefined;
  let reveal: Animation | undefined;
  let delay = 0;
  let selected: Point | undefined;
  let position = 0;
  let frame = 0;
  let destination: 0 | 1 = 0;

  function stop() {
    win.clearTimeout(delay);
    win.cancelAnimationFrame(frame);
    frame = 0;
  }
  signal.addEventListener("abort", stop, { once: true });
  function paint(p: number) {
    position = p;
    (trace ??= mountTrace()).draw(1, p);
    if (p === 0 || p === 1 || !status.hasChildNodes()) {
      const cue = p === 1 ? scene.step : scene.before;
      status.innerHTML = renderLatexToHtml(latex(cue.line), { output: "htmlAndMathml", throwOnError: true });
    }
  }
  function label() {
    if (selected) follow.textContent = destination === 0
      ? "← Follow " + meanings[selected].symbol + " back"
      : "Follow " + meanings[selected].symbol + " forward →";
  }
  // Only sample the original log transition. The document clock stays
  // suspended at the exact occurrence, even when this motion reverses.
  function play() {
    stop();
    const start = position, end = destination;
    destination = end === 0 ? 1 : 0;
    label();
    if (media.matches || start === end) {
      try { paint(end); } catch (cause) { fail(cause); }
      return;
    }
    const began = win.performance.now();
    const duration = 1500 * Math.abs(end - start);
    function advance(time: number) {
      try {
        const t = Math.max(0, (time - began) / duration);
        paint(t >= 1 ? end : start + (end - start) * t);
        frame = t >= 1 ? 0 : win.requestAnimationFrame(advance);
      } catch (cause) { fail(cause); }
    }
    frame = win.requestAnimationFrame(advance);
  }
  follow.onclick = play;
  function settle() {
    reveal?.cancel();
    reveal = undefined;
  }
  signal.addEventListener("abort", settle, { once: true });
  win.addEventListener("resize", settle, { signal });
  media.addEventListener("change", settle, { signal });

  return {
    get active() { return !!selected; },
    open(point: Point, p: number) {
      status.replaceChildren();
      selected = point;
      paper.dataset["point"] = point;
      title.textContent = meanings[point].title;
      copy.textContent = context?.copy ?? meanings[point].copy;
      cards.show([paper], "Back to the equation", context?.question ?? scene.step.label);
      paint(media.matches ? Math.round(p) : p);
      destination = position === 0 ? 1 : 0;
      label();
      close.focus({ preventScroll: true });
    },
    refresh() {
      stop();
      trace?.invalidate();
      if (!selected) return;
      paint(media.matches ? Math.round(position) : position);
      destination = position === 0 ? 1 : 0;
      label();
    },
    clear() {
      settle();
      stop();
      selected = undefined;
    },
    lift(destination: string | undefined, update: () => void, origin?: DOMRect) {
      const leaving = selected;
      cards.lift(destination, update);
      if (signal.aborted) return;
      // History restores the paused pose. Only an explicit Follow gesture
      // requests playback after the sheet has arrived.
      if (origin && selected) {
        if (media.matches) play();
        else delay = win.setTimeout(play, 360);
      }
      if (media.matches || paper.hidden) return;
      const rect = paper.getBoundingClientRect();
      const parent = pin.querySelector<HTMLElement>('[data-depth="0"]')!;
      const anchor = leaving && symbolAnchor(parent.querySelector<HTMLElement>(".rw-stage")!, leaving);
      const box = origin ?? anchor?.mark;
      if (!box) return;
      // The parent is itself sliding back into place. Use local coordinates
      // for the returning mark so that shift is not counted twice.
      const frame = origin ? rect : parent.getBoundingClientRect();
      const inset = [box.top - frame.top, frame.right - box.right, frame.bottom - box.bottom, box.left - frame.left];
      const small = { clipPath: "inset(" + inset.map(n => n + "px").join(" ") + " round .4rem)" };
      const full = { clipPath: "inset(0px 0px 0px 0px round .32rem)" };
      reveal = paper.animate(origin ? [small, full] : [full, small], {
        duration: origin ? 310 : 205, easing: "ease-in-out"
      });
    }
  };
}
