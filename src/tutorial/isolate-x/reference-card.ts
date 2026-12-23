import { renderLatexToHtml } from "../../rendering/katex-adapter.ts";
import { latex, lesson, type LessonCue } from "./score.ts";
import type { Place } from "./clock.ts";
import { lessonReference } from "./reference.ts";
import "./reference.css";

type Landing = "explain" | "result" | "both-sides";
type Destination = (cue: LessonCue, landing: Landing) => void;

export function referenceCard(pin: HTMLElement, entry: Place, current: Place, choose: Destination) {
  const doc = pin.ownerDocument;
  const model = lessonReference(lesson, entry, current);
  const paper = doc.createElement("section");
  paper.dataset["sheet"] = "reference";
  paper.className = "rw-group";
  paper.setAttribute("aria-label", "Isolate x reference");
  paper.innerHTML = `<button type="button" class="rw-card-close" data-study-return aria-label="Close and return to the lesson">×</button>
    <div class="rw-prompts">
      <div role="tablist" aria-label="Find a step">
        <button role="tab" id="ix-lesson" aria-controls="ix-outline"><span>Lesson</span></button>
        <button role="tab" id="ix-compare" aria-controls="ix-table">Compare</button>
      </div>
      <div class="ix-context"></div>
      <div class="ix-views">
        <div role="tabpanel" id="ix-outline" aria-labelledby="ix-lesson"></div>
        <div role="tabpanel" inert id="ix-table" aria-labelledby="ix-compare"></div>
      </div>
      <label><input type="checkbox"> Show all worked steps</label>
    </div>`;
  const tabs = [...paper.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panels = [...paper.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
  const [outline, table] = [panels[0]!, panels[1]!];
  const reveal = paper.querySelector("input")!;
  const later: HTMLElement[] = [];
  function element<K extends keyof HTMLElementTagNameMap>(tag: K, parent: HTMLElement, text = "") {
    const el = doc.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function math(parent: HTMLElement, cue: LessonCue) {
    const span = element("span", parent);
    span.innerHTML = renderLatexToHtml(latex(cue.line), { displayMode: false, output: "htmlAndMathml", throwOnError: true });
    if (!model.known(cue) && cue.section !== "practice") later.push(span);
  }
  function showLabel(parent: HTMLElement, cue: LessonCue) {
    const label = element("span", parent, cue.label);
    if (cue.preview && !model.started(cue)) {
      later.push(label);
      element("span", parent, cue.preview).className = "ix-preview";
    }
  }
  const context = paper.querySelector<HTMLElement>(".ix-context")!;
  if (model.step === model.established) {
    context.textContent = "Choose a step to visit, then return here.";
  } else {
    element("span", context, current.cue === entry.cue ? "Last equation" : "Before your visit");
    math(context, model.established);
  }

  function link(parent: HTMLElement, cue: LessonCue, landing: Landing = "explain") {
    const button = element("button", parent);
    button.dataset["visit"] = cue.id;
    button.addEventListener("click", () => choose(cue, landing));
    return button;
  }
  for (const [i, { title, steps }] of model.groups.entries()) {
    const group = element("details", outline);
    group.open = steps.includes(model.step);
    const summary = element("summary", group);
    const name = element("span", summary, "0" + (i + 1) + "  ");
    element("span", name, title).dataset["chapter"] = steps[0]!.section ?? "linear";
    if (group.open) summary.setAttribute("aria-current", "location");
    math(summary, steps[0]!);
    for (const cue of steps) {
      const row = link(group, cue, cue.section === "practice" ? "result" : "explain");
      if (cue === model.step) row.setAttribute("aria-current", "step");
      showLabel(row, cue);
      math(row, cue);
      if (cue.claim) {
        const branch = link(group, cue, "both-sides");
        branch.className = "ix-branch";
        branch.textContent = "↳ Why both sides?";
      }
    }
  }
  for (const pair of model.pairs) {
    const group = element("section", table);
    const ready = pair.cells.every(cell => model.started(cell.cue));
    const heading = element("h3", group);
    const caption = element("span", heading, pair.heading);
    if (!ready && pair.preview) {
      later.push(caption);
      element("span", heading, pair.preview).className = "ix-preview";
    }
    for (const { cue, result, note, title } of pair.cells) {
      const cell = link(group, cue, result ? "result" : "explain");
      element("span", cell, title + ". ").className = "rw-audible";
      if (cue === model.step) cell.setAttribute("aria-current", "step");
      if (!note || result) math(cell, cue);
      const shown = result || !note ? model.known(cue) : model.started(cue);
      if (note) {
        const why = element("span", cell, note);
        if (!shown) later.push(why);
      }
      if (!shown) element("span", cell, cue.preview ?? cue.label).className = "ix-preview";
    }
  }

  function disclose() {
    for (const item of later) item.hidden = !reveal.checked;
    for (const item of paper.querySelectorAll<HTMLElement>(".ix-preview")) item.hidden = reveal.checked;
  }
  function select(index: number) {
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      // Keep both scrollports laid out. Only the destination can receive input.
      panels[i]!.inert = i !== index;
    });
    tabs[index]!.focus({ preventScroll: true });
  }
  tabs.forEach((tab, i) => {
    tab.onclick = () => select(i);
    tab.onkeydown = event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      select(event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - i);
    };
  });
  reveal.onchange = disclose;
  disclose();
  paper.hidden = true;
  pin.append(paper);
  return {
    paper,
    open() {
      select(0);
      const marker = outline.querySelector<HTMLElement>('[aria-current="step"]')!;
      // Keep the chapter title above the selected row on narrow screens.
      const heading = outline.querySelector<HTMLElement>("details[open] summary")!;
      const top = outline.getBoundingClientRect().top;
      const room = (outline.clientHeight - marker.offsetHeight) / 2;
      outline.scrollTop = marker.getBoundingClientRect().top - top - Math.max(heading.offsetHeight, room);
    }
  };
}
