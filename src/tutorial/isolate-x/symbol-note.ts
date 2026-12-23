import { logScope } from "./log-scope.ts";
import { type Cue } from "./score.ts";
import { type logReading, meanings, pickSymbol, symbolAnchor, type Point } from "./pointing.ts";

export function symbolNote(paper: HTMLElement, signal: AbortSignal, scene: ReturnType<typeof logReading>,
  expand: (point: Point, origin: DOMRect) => void, fail: (cause: unknown) => void) {
  const doc = paper.ownerDocument, win = doc.defaultView!;
  const stage = paper.querySelector<HTMLElement>(".rw-stage")!;
  // The live KaTeX paint changes owners and is aria-hidden. Keep the two
  // tab stops stable and project their focus onto the current painted marks.
  const keys = doc.createElement("div");
  keys.className = "rw-audible";
  keys.hidden = true;
  const note = doc.createElement("div");
  note.className = "ix-note";
  note.hidden = true;
  note.id = "ix-note";
  note.innerHTML = `<p id="ix-definition"><strong></strong> <span></span></p>
    <button type="button" aria-describedby="ix-definition"></button>`;
  const more = note.querySelector("button")!;
  more.className = "ix-expand";
  const simple = note.querySelector("p")!;
  const title = note.querySelector("strong")!, definition = note.querySelector("span")!;
  let scope: ReturnType<typeof logScope> | undefined;
  paper.append(keys, note);
  let complete = false;
  let current: Point | undefined;
  let hovered: Point | undefined;
  let timer = 0;
  let cueTimer = 0;
  let returning = false;
  let readingY = win.scrollY;
  const pinned = () => note.hasAttribute("data-pinned");
  const controls = new Map<Point, HTMLButtonElement>();
  function focus(point: Point) {
    returning = true;
    controls.get(point)!.focus({ preventScroll: true });
    returning = false;
    paper.dataset["point"] = point;
  }
  function dismiss(restoreFocus = false) {
    win.clearTimeout(timer);
    hovered = undefined;
    stage.style.cursor = "";
    delete paper.dataset["point"];
    const previous = current;
    current = undefined;
    note.hidden = true;
    scope?.hide();
    note.removeAttribute("data-scoped");
    note.getAnimations().forEach(animation => animation.cancel());
    note.removeAttribute("data-pinned");
    if (previous) {
      controls.get(previous)!.setAttribute("aria-expanded", "false");
      if (restoreFocus) focus(previous);
    }
  }
  function show(point: Point, pin: boolean) {
    const anchor = symbolAnchor(stage, point);
    if (!anchor || keys.hidden || paper.inert) return;
    if (current && current !== point) dismiss();
    win.clearTimeout(timer);
    readingY = win.scrollY;
    const expanding = pin && current === point && !pinned();
    const priorHeight = expanding ? note.offsetHeight : 0;
    current = point;
    paper.dataset["point"] = point;
    const item = meanings[point];
    title.textContent = item.title + ".";
    definition.textContent = pin ? item.detail : item.hint;
    const scoped = pin && point === "base" && complete;
    if (scoped) {
      try { (scope ??= logScope(stage, note)).show(); } catch (cause) { fail(cause); return; }
    } else scope?.hide();
    simple.hidden = scoped;
    note.toggleAttribute("data-scoped", scoped);
    more.setAttribute("aria-describedby", scoped ? "ix-reading" : "ix-definition");
    more.hidden = !pin;
    more.textContent = scoped ? "Follow 2 ↗" : "Follow " + (point === "base" ? "the 2" : "x") + " ↗";
    note.toggleAttribute("data-adjacent", anchor.adjacent);
    note.toggleAttribute("data-pinned", pin);
    note.hidden = false;
    const rect = paper.getBoundingClientRect();
    const x = anchor.mark.left + anchor.mark.width / 2 - rect.left;
    const left = Math.max(6, Math.min(x - note.offsetWidth / 2, rect.width - note.offsetWidth - 6));
    note.style.left = left + "px";
    note.style.setProperty("--tip", (x - left) + "px");
    // A short viewport can clip the action below the equation. In that
    // case open upward, keeping the selected mark and action reachable.
    const below = anchor.bottom + 12;
    const flip = below + note.offsetHeight > win.innerHeight - 5;
    const prose = flip && paper.querySelector(".rw-essay-prose p:not([inert])");
    const ceiling = prose ? Math.min(prose.getBoundingClientRect().top - 8, anchor.mark.top - 12) : anchor.mark.top - 12;
    const above = Math.max(5, ceiling - note.offsetHeight);
    if (flip) note.removeAttribute("data-adjacent");
    note.style.top = ((flip ? above : below) - rect.top) + "px";
    if (expanding && !flip && !win.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      note.animate([{ height: priorHeight + "px" }, { height: note.offsetHeight + "px" }],
        { duration: 160, easing: "ease-out" });
    }
    if (pin) {
      controls.get(point)!.setAttribute("aria-expanded", "true");
      more.focus({ preventScroll: true });
    }
  }
  for (const point of ["base", "unknown"] as const) {
    const key = doc.createElement("button");
    key.textContent = "Inspect " + meanings[point].symbol;
    key.setAttribute("aria-expanded", "false");
    key.setAttribute("aria-controls", note.id);
    key.setAttribute("aria-description", meanings[point].hint);
    key.onfocus = () => { if (!returning) show(point, false); };
    key.onclick = () => show(point, true);
    key.onblur = () => { if (!pinned()) dismiss(); };
    controls.set(point, key);
    keys.append(key);
  }
  more.onclick = () => { if (current) expand(current, note.getBoundingClientRect()); };
  stage.addEventListener("pointermove", event => {
    if (keys.hidden || pinned() || event.pointerType !== "mouse" || event.buttons) return;
    const point = pickSymbol(stage, event.clientX, event.clientY);
    stage.toggleAttribute("data-nearby", true);
    if (hovered === point) return;
    dismiss();
    if (!point) return;
    readingY = win.scrollY;
    hovered = point;
    stage.style.cursor = "pointer";
    paper.dataset["point"] = point;
    timer = win.setTimeout(() => show(point, false), 260);
  }, { signal });
  stage.addEventListener("pointerleave", () => {
    stage.removeAttribute("data-nearby");
    if (!pinned() && hovered) dismiss();
  }, { signal });
  stage.addEventListener("click", event => {
    if (keys.hidden || paper.inert || event.button !== 0) return;
    const point = pickSymbol(stage, event.clientX, event.clientY);
    if (point) show(point, true);
  }, { signal });
  doc.addEventListener("pointerdown", e => {
    if (keys.hidden || !(e.target instanceof Node) || note.contains(e.target) || keys.contains(e.target)) return;
    if (current && stage.contains(e.target) && pickSymbol(stage, e.clientX, e.clientY) === current) return;
    dismiss();
  }, { capture: true, signal });
  doc.addEventListener("focusin", e => {
    if (pinned() && e.target instanceof Node && !note.contains(e.target) && !keys.contains(e.target)) dismiss();
  }, { signal });
  win.addEventListener("keydown", e => {
    if (e.key === "Escape" && (current || hovered)) {
      e.preventDefault();
      dismiss(pinned());
    }
  }, { signal });
  win.addEventListener("scroll", () => {
    if ((current || hovered) && readingY !== win.scrollY) {
      if (note.contains(doc.activeElement)) paper.focus({ preventScroll: true });
      dismiss();
    }
  }, { passive: true, signal });
  function stopDiscovery() {
    win.clearTimeout(cueTimer);
    stage.removeAttribute("data-discover");
  }
  signal.addEventListener("abort", () => {
    stopDiscovery();
    win.clearTimeout(timer);
  }, { once: true });

  return {
    focus, dismiss,
    reading(cue: Cue, requested: number, shown: number) {
      // Only seekable occurrences can open a trace. Reduced motion may
      // show its final notation earlier, but cannot extend the visit.
      const available = scene.position(cue, requested) !== undefined;
      const settled = available && scene.position(cue, shown) === 1;
      if (available === !keys.hidden && complete === settled) return;
      complete = settled;
      if (!available) {
        stage.removeAttribute("data-nearby");
        if (keys.contains(doc.activeElement) || note.contains(doc.activeElement)) paper.focus({ preventScroll: true });
        dismiss();
      }
      stopDiscovery();
      if (available && win.matchMedia("(hover: none)").matches) {
        stage.setAttribute("data-discover", "");
        cueTimer = win.setTimeout(stopDiscovery, 3200);
      }
      keys.hidden = !available;
      paper.toggleAttribute("data-explorable", available);
    }
  };
}
