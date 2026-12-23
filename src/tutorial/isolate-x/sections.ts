import { renderKpFocusDeckAnnotation } from "../focus-deck-annotation.ts";
import { interval, practiceWindow, type lessonClock } from "./clock.ts";
import { drawLine } from "./notation.ts";
import { AlgebraGap, sections } from "./score.ts";

type Clock = ReturnType<typeof lessonClock>;

// Only the algebra score knows when the same marks mean a different
// problem. Keep the reference visible while the live x changes role.
function sectionReading(clock: Clock) {
  function opening(name: keyof typeof sections) {
    const row = clock.rows.find(r => r.cue.section === name);
    if (!row) throw new AlgebraGap("invalid-score", "Missing section " + name);
    return row;
  }
  const compare = opening("compare"), exponent = opening("exponent"), practice = opening("practice");
  if (clock.rows[compare.index - 1]?.cue.line !== sections.compare.reference ||
      compare.cue.action !== "raise" || compare.cue.line !== exponent.cue.line ||
      exponent.index !== compare.index + 1 || practice.index <= exponent.index)
    throw new AlgebraGap("invalid-score", "The comparison must retain the factor and lead into its exponent.");

  return (y: number, reduced: boolean) => {
    const ramp = (start: number, end: number) => reduced
      ? Number(y >= (start + end) / 2) : interval(y, start, end);
    const lead = (row: typeof compare, a: number, b: number) =>
      ramp(row.top + (row.start - row.top) * a, row.top + (row.start - row.top) * b);
    const release = (row: typeof compare) => ramp(clock.rows[row.index - 1]!.end, row.top);
    const leaveComparison = lead(exponent, 0, .22);
    const split = lead(compare, .34, .92);
    const leaveCheck = release(practice);
    const heading = lead(exponent, .21, .46);
    const question = (a: number, b: number) => ramp(practice.start + a * (practice.end - practice.start),
      practice.start + b * (practice.end - practice.start));
    const tryIt = question(.02, practiceWindow.withdraw);
    const prompt = question(practiceWindow.settled, 1);
    return {
      comparison: lead(compare, 0, .32) - leaveComparison,
      split, reference: lead(compare, .34, .68) - leaveComparison,
      factor: lead(compare, .7, 1) - leaveComparison,
      exponent: ramp(compare.start + .72 * (compare.end - compare.start), compare.end) - leaveComparison,
      lesson: heading - leaveCheck, settle: lead(exponent, .52, .85),
      practice: tryIt, invite: question(.48, .68),
      hideEquation: reduced && tryIt === 1 && !question(practiceWindow.introduce, practiceWindow.settled),
      copy: 1 - release(compare) + lead(exponent, .79, 1) - leaveCheck
        + prompt,
      arrow: 1 - prompt
    };
  };
}

export function mountSections(paper: HTMLElement, clock: Clock) {
  const read = sectionReading(clock);
  const doc = paper.ownerDocument;
  const prompts = paper.querySelector<HTMLElement>(".rw-prompts")!;
  const guide = prompts.querySelector<HTMLElement>(".rw-guide")!;
  const stage = paper.querySelector<HTMLElement>(".rw-stage")!;
  const titles = doc.createElement("div");
  titles.className = "rw-section-titles";
  prompts.prepend(titles);
  function trigger(label: string) {
    const button = doc.createElement("button");
    button.type = "button";
    button.dataset["openLesson"] = "";
    const text = doc.createElement("span");
    text.textContent = label;
    button.append(text);
    button.title = "Open Lesson and Compare (C)";
    button.setAttribute("aria-keyshortcuts", "c");
    return button;
  }
  const menu = trigger("Lesson");
  titles.append(menu);
  function heading(name: keyof typeof sections) {
    const h = doc.createElement("h2");
    h.append(trigger(sections[name].title));
    h.dataset["section"] = name;
    titles.append(h);
    return (opacity: number, settled: number) => {
      if (h.hidden !== (opacity === 0)) h.hidden = opacity === 0;
      if (h.hidden) return;
      h.style.opacity = String(opacity);
      h.style.setProperty("--center", String(1 - settled));
    };
  }
  const compare = heading("compare"), lesson = heading("exponent"), practice = heading("practice");
  const reference = doc.createElement("div");
  reference.className = "rw-factor-reference";
  drawLine(reference, sections.compare.reference, "isolate.comparison");
  stage.append(reference);
  stage.classList.add("kp-annotation-plane");
  function label(id: string, text: string) {
    stage.insertAdjacentHTML("beforeend", renderKpFocusDeckAnnotation({ entityId: id, text, role: "support" }));
    return stage.querySelector<HTMLElement>(`[data-kp-focus-deck-annotation="${id}"]`)!;
  }
  const first = label("factor", sections.compare.before);
  const second = label("power", sections.compare.after);
  return {
    paint(y: number, reduced: boolean) {
      const state = read(y, reduced);
      compare(state.comparison, 1);
      lesson(state.lesson, state.settle);
      practice(state.practice, state.invite);
      menu.hidden = state.comparison + state.lesson + state.practice > 0;
      guide.style.opacity = String(state.copy);
      stage.style.opacity = state.hideEquation ? "0" : "";
      if (!state.copy && !state.comparison) guide.setAttribute("aria-hidden", "true");
      else guide.removeAttribute("aria-hidden");
      reference.style.opacity = String(state.reference);
      reference.style.setProperty("--split", String(state.split));
      first.style.opacity = String(state.factor);
      second.style.opacity = String(state.exponent);
      paper.style.setProperty("--continue-opacity", String(state.arrow));
      paper.toggleAttribute("data-continue", state.arrow > 0);
    }
  };
}
