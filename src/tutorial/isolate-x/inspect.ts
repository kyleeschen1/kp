import { renderLatexToHtml } from "../../rendering/katex-adapter.ts";
import { latex, type Cue } from "./score.ts";
import { type logReading, meanings, pickSymbol, type Point } from "./pointing.ts";
import "./inspect.css";

export function mountInspection(paper: HTMLElement, signal: AbortSignal, media: MediaQueryList,
  scene: ReturnType<typeof logReading>, draw: (index: number, p: number) => void, choose: (point: Point) => void, fail: (cause: unknown) => void) {
  const doc = paper.ownerDocument, win = doc.defaultView!;
  const stage = paper.querySelector<HTMLElement>(".rw-stage")!;
  const prompts = paper.querySelector<HTMLElement>(".rw-prompts")!;
  const audible = paper.querySelector<HTMLElement>(".rw-audible")!;
  const info = doc.createElement("div");
  info.className = "ix-insight";
  info.hidden = true;
  info.innerHTML = `<h2 id="ix-term"></h2><p id="ix-meaning"></p>
    <button class="rw-card-close" aria-label="Close and return to the equation">×</button>
    <span class="rw-audible" role="status"></span>`;
  const title = info.querySelector("h2")!, copy = info.querySelector("p")!;
  const status = info.querySelector("span")!;
  const close = info.querySelector("button")!;
  close.setAttribute("aria-describedby", "ix-term ix-meaning");
  close.onclick = () => win.history.back();
  const tools = doc.createElement("div");
  tools.className = "ix-inspect";
  tools.hidden = true;
  tools.innerHTML = `<span>Inspect</span><button data-inspect="base" aria-label="Inspect 2">2</button>
    <button data-inspect="unknown" aria-label="Inspect x">x</button><button class="ix-follow" hidden></button>`;
  const follow = tools.querySelector<HTMLButtonElement>(".ix-follow")!;
  paper.append(info, tools);
  let selected: Point | undefined;
  let position = 0;
  let frame = 0;
  let destination: 0 | 1 = 0;

  function light(point?: Point) {
    if (paper.dataset["point"] === point) return;
    if (point) paper.dataset["point"] = point;
    else delete paper.dataset["point"];
  }
  function control(point: Point) {
    return tools.querySelector<HTMLButtonElement>('[data-inspect="' + point + '"]')!;
  }
  function bind(point: Point) {
    const button = control(point);
    button.onclick = () => choose(point);
    button.onfocus = () => light(point);
    button.onblur = () => light(selected);
  }
  bind("base");
  bind("unknown");
  stage.addEventListener("click", event => {
    if (tools.hidden || selected || paper.inert || event.button !== 0) return;
    const point = pickSymbol(stage, event.clientX, event.clientY);
    if (point) choose(point);
  }, { signal });
  stage.addEventListener("pointermove", event => {
    if (tools.hidden || selected || event.pointerType !== "mouse") return;
    const point = pickSymbol(stage, event.clientX, event.clientY);
    stage.style.cursor = point ? "pointer" : "";
    light(point);
  }, { signal });
  stage.addEventListener("pointerleave", () => light(selected), { signal });

  function stop() {
    win.cancelAnimationFrame(frame);
    frame = 0;
  }
  signal.addEventListener("abort", stop, { once: true });
  function paint(p: number) {
    position = p;
    draw(scene.index, p);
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
  follow.onclick = () => {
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
  };
  return {
    get active() { return !!selected; },
    reading(cue: Cue, p: number) {
      const available = scene.position(cue, p) !== undefined;
      if (available === !tools.hidden) return;
      tools.hidden = !available;
      if (!available) {
        stage.style.cursor = "";
        light();
        if (tools.contains(doc.activeElement)) paper.focus({ preventScroll: true });
      }
    },
    open(point: Point, p: number) {
      stop();
      selected = point;
      paper.setAttribute("data-studying", "");
      prompts.inert = true;
      audible.hidden = true;
      title.textContent = meanings[point].title;
      copy.textContent = meanings[point].copy;
      info.hidden = tools.hidden = follow.hidden = false;
      stage.style.cursor = "";
      light(point);
      paint(media.matches ? Math.round(p) : p);
      destination = position === 0 ? 1 : 0;
      label();
      close.focus({ preventScroll: true });
    },
    refresh() {
      stop();
      paint(media.matches ? Math.round(position) : position);
      destination = position === 0 ? 1 : 0;
      label();
    },
    clear() {
      if (!selected) return;
      stop();
      selected = undefined;
      paper.removeAttribute("data-studying");
      prompts.inert = audible.hidden = false;
      info.hidden = follow.hidden = true;
      status.replaceChildren();
      light();
    },
    focus(point: Point) { control(point).focus({ preventScroll: true }); }
  };
}
