import { renderLatexToHtml } from "../../rendering/katex-adapter.ts";
import { logScopes } from "./pointing.ts";
import { AlgebraGap } from "./score.ts";

// Local to the completed logarithm. The arrow keys traverse containment,
// while Follow still refers to the 2 that opened the note.
export function logScope(stage: HTMLElement, note: HTMLElement) {
  const doc = stage.ownerDocument;
  const path = doc.createElement("div");
  path.className = "ix-path";
  path.setAttribute("role", "radiogroup");
  path.setAttribute("aria-label", "Read from the base to the whole expression");
  const readings = doc.createElement("div");
  readings.className = "ix-readings";
  readings.setAttribute("aria-live", "polite");
  readings.setAttribute("aria-atomic", "true");
  readings.id = "ix-reading";
  const field = doc.createElement("div");
  field.className = "ix-field";
  stage.append(field);
  note.prepend(path, readings);

  let selected = 0;
  let bounds: DOMRect[] = [];
  const options = logScopes.map((scope, i) => {
    const words = doc.createElement("p");
    const title = doc.createElement("strong");
    title.textContent = scope.title + ". ";
    words.append(title, scope.detail);
    readings.append(words);
    const button = doc.createElement("button");
    button.type = "button";
    button.setAttribute("role", "radio");
    button.setAttribute("aria-label", scope.label);
    button.innerHTML = renderLatexToHtml(scope.tex, { output: "html", throwOnError: true });
    button.onpointerenter = event => { if (event.pointerType === "mouse") highlight(i); };
    button.onpointerleave = () => highlight(selected);
    button.onclick = () => select(i);
    path.append(button);
    return { button, words };
  });
  function highlight(index: number) {
    const rect = bounds[index];
    if (!rect) return;
    field.style.left = rect.x + "px";
    field.style.top = rect.y + "px";
    field.style.width = rect.width + "px";
    field.style.height = rect.height + "px";
  }
  function select(index: number) {
    selected = index;
    options.forEach(({ button, words }, i) => {
      const active = index === i;
      button.setAttribute("aria-checked", String(active));
      button.tabIndex = active ? 0 : -1;
      words.setAttribute("aria-hidden", String(!active));
    });
    highlight(index);
  }
  note.addEventListener("keydown", event => {
    if (path.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
    const delta = event.key === "ArrowUp" || event.key === "ArrowRight" ? 1
      : event.key === "ArrowDown" || event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    select(Math.min(options.length - 1, Math.max(0, selected + delta)));
    options[selected]!.button.focus({ preventScroll: true });
  });

  function hide() {
    field.hidden = path.hidden = readings.hidden = true;
    stage.removeAttribute("data-show-scope");
    bounds = [];
  }
  hide();
  return {
    hide,
    show() {
      // Measure the active native copy once. Scroll or resize closes the
      // note, so exploring its ancestors never measures during motion.
      const root = stage.querySelector('[data-live="target-native"] [data-endpoint="target"], [data-live="source-native"] [data-endpoint="source"]');
      const frame = stage.getBoundingClientRect();
      const marks = new Map<string, DOMRect>();
      bounds = logScopes.map(scope => {
        const boxes = scope.members.map(id => {
          const cached = marks.get(id);
          if (cached) return cached;
          const rect = root?.querySelector('[data-kp-semantic-entity-id="' + id + '"]')?.getBoundingClientRect();
          if (!rect?.width || !rect.height) throw new AlgebraGap("missing-target", "Missing logarithm part: " + id);
          marks.set(id, rect);
          return rect;
        });
        const left = Math.min(...boxes.map(box => box.left));
        const top = Math.min(...boxes.map(box => box.top));
        const right = Math.max(...boxes.map(box => box.right));
        const bottom = Math.max(...boxes.map(box => box.bottom));
        return new DOMRect(left - frame.left, top - frame.top, right - left, bottom - top);
      });
      select(0);
      stage.setAttribute("data-show-scope", "");
      field.hidden = path.hidden = readings.hidden = false;
    }
  };
}
