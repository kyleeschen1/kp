import { isWatchTarget, targetIds, type WatchTarget } from "./attention.ts";
import { availableTargets, canCompare, type Evidence, witness } from "./evidence.ts";
import { evidenceFrame, explanation } from "./explanation.ts";
import { pickTargets, selectMarks, shortcuts, targetLabel } from "./picking.ts";
import { setText, type mountPlate } from "./plate.ts";
import { score, type WatchFrame } from "./score.ts";

const buttons = targetIds.map(id => `<button type="button" data-pick="${id}">${targetLabel(id)}</button>`).join("");

export function mountInquiry(pin: HTMLElement, stage: HTMLElement, plate: ReturnType<typeof mountPlate>, groupId: string) {
  const doc = pin.ownerDocument;
  const name = `watch-inquiry-${groupId}`;
  const question = doc.createElement("div");
  question.className = "rw-inquiry";
  question.hidden = true;
  question.innerHTML = `<h3 id="${name}"></h3><p id="${name}-body"></p>`;
  const prompts = pin.querySelector<HTMLElement>(".rw-prompts")!;
  prompts.append(question);
  const tools = doc.createElement("div");
  tools.className = "rw-tools";
  tools.innerHTML = `<div class="rw-picks">
    ${buttons}<button type="button" data-choose aria-expanded="false">Inspect…</button>
    <div class="rw-choices" hidden role="group" aria-label="What would you like to follow?">
      ${buttons}<button type="button" data-dismiss>Close</button>
    </div></div>
    <div class="rw-controls" hidden>
      <button type="button" data-compare>Where did this come from?</button>
      <div class="rw-examples" hidden>
        <button type="button" data-example="then">Earlier example</button>
        <button type="button" data-example="here">Use this instant</button>
      </div>
      <label class="rw-slider" hidden>Limit <input type="range" min="0" max="100" step="1"
        aria-label="Comparison in hundredths of a second"><span>1 s</span></label>
      <div class="rw-actions"><button type="button" data-resume>Resume</button>
        <button type="button" data-copy>Copy link</button><span role="status"></span></div>
      <input class="rw-copy" aria-label="Link to this evidence" readonly hidden>
    </div>`;
  stage.after(tools);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => tools.querySelector<T>(selector)!;
  const picks = find(".rw-picks"), choices = find(".rw-choices"), choose = find("button[data-choose]");
  const controls = find(".rw-controls"), compare = find("[data-compare]");
  const slider = find(".rw-slider"), range = find<HTMLInputElement>('input[type="range"]');
  const examples = find(".rw-examples"), link = find<HTMLInputElement>(".rw-copy");
  const feedback = find('[role="status"]');
  const list = (parent: HTMLElement, ids: readonly WatchTarget[]) => {
    for (const item of parent.querySelectorAll<HTMLButtonElement>(":scope > [data-pick]")) {
      const id = item.dataset["pick"]!;
      item.hidden = !isWatchTarget(id) || !ids.includes(id);
    }
  };
  const dismiss = (focus = false) => {
    choices.hidden = true;
    choose.setAttribute("aria-expanded", "false");
    if (focus) (choose.hidden ? find(".rw-picks > button:not([hidden])") : choose).focus({ preventScroll: true });
  };
  const showChoices = (options: readonly WatchTarget[]) => {
    list(choices, options);
    choices.hidden = false;
    choose.setAttribute("aria-expanded", "true");
    choices.querySelector<HTMLButtonElement>("button:not([hidden])")!.focus({ preventScroll: true });
  };
  list(picks, []);
  let previous: string | undefined;
  return {
    dismiss,
    choosing: () => !choices.hidden,
    focus() {
      const control = !compare.hidden ? compare : !examples.hidden ? find('[data-example][aria-pressed="true"]')
        : !slider.hidden ? range : find("[data-resume]");
      control.focus({ preventScroll: true });
    },
    choose(frame: WatchFrame, event: MouseEvent) {
      const options = choose === event.target ? availableTargets(frame) : pickTargets(stage, event, frame);
      if (options.length === 1) return options[0];
      if (options.length) showChoices(options);
      return undefined;
    },
    reading(frame: WatchFrame) {
      const available = availableTargets(frame);
      const current = [frame.id, ...available].join(".");
      if (current === previous && question.hidden) return;
      previous = current;
      dismiss();
      if (!question.hidden) {
        question.hidden = true;
        controls.hidden = true;
        picks.hidden = false;
        pin.removeAttribute("role");
        pin.removeAttribute("aria-modal");
        pin.removeAttribute("aria-labelledby");
        pin.removeAttribute("aria-describedby");
        delete pin.dataset["inspecting"];
        delete pin.dataset["observedTime"];
        selectMarks(stage);
      }
      const prominent = pin.hasAttribute("data-cinema") ? [] : shortcuts(frame);
      list(picks, prominent);
      choose.hidden = available.length <= prominent.length;
      picks.hidden = !available.length;
    },
    present(e: Evidence) {
      dismiss();
      const w = witness(e);
      const text = explanation(e, w);
      const observed = evidenceFrame(w);
      pin.dataset["inspecting"] = e.target;
      pin.dataset["observedTime"] = String(observed.reading.end);
      pin.setAttribute("role", "dialog");
      pin.setAttribute("aria-modal", "true");
      pin.setAttribute("aria-labelledby", name);
      pin.setAttribute("aria-describedby", `${name}-body`);
      question.hidden = false;
      controls.hidden = false;
      picks.hidden = true;
      link.hidden = true;
      setText(feedback, "");
      setText(question.querySelector("h3")!, text.title);
      setText(question.querySelector("p")!, text.body);
      const comparing = e.visit.kind === "comparison";
      compare.hidden = !canCompare(e.target) || comparing;
      slider.hidden = !comparing;
      examples.hidden = !comparing || (w.source.reading.end === score.time && w.source.reading.width === score.width);
      if (e.visit.kind === "comparison") {
        for (const option of examples.querySelectorAll<HTMLElement>("[data-example]"))
          option.setAttribute("aria-pressed", String(option.dataset["example"] === e.visit.example));
        range.value = String(e.visit.hundredths);
        const duration = e.visit.hundredths === 0 ? "Limit" : `${e.visit.hundredths / 100} s`;
        range.setAttribute("aria-valuetext", duration);
        setText(slider.querySelector("span")!, duration);
      }
      plate.paint(observed, w.kind === "finite");
      selectMarks(stage, w.kind === "mark" ? e.target : w.kind === "finite" ? "outgoing" : "remove");
    },
    async copy(address: string) {
      try {
        await doc.defaultView!.navigator.clipboard.writeText(address);
        setText(feedback, "Copied");
      } catch {
        link.value = address;
        link.hidden = false;
        link.select();
      }
    }
  };
}
