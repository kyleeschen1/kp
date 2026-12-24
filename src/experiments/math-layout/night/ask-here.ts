import { createKpReaderSemanticFocusService } from "../../../reader/runtime/semantic-focus.ts";
import { draw } from "../ink.ts";
import { layout } from "../layout.ts";
import { fractionStep } from "../distribution.ts";
import { button } from "./dom.ts";
import { factorTopics, intent } from "./factor-address.ts";
import { slotView } from "./slot-view.ts";
import "./ask-here.css";

type Topics = ReturnType<typeof factorTopics>;
type Choice = ReturnType<Topics["available"]>[number];

export function mount(root: HTMLElement) {
  root.innerHTML = `<div class="ask pairing">
    <section class="panel" id="equation">
      <div class="eyebrow">Case 01   ·   <span class="restriction">d ≠ −1</span></div>
      <div id="live"></div>
      <div class="controls line" id="letters"><span>Explain</span></div>
    </section>
    <section id="definition" class="panel">
      <div id="waiting">
        <span class="eyebrow">On the page</span>
        <h2>One name, several jobs</h2>
        <p>The colored letter belongs to a product and to the numerator. When the sum opens, the letter appears twice.</p>
        <p class="note">Choose a colored letter or use the buttons beneath the equation. The frame will wait for you.</p>
      </div>
      <div hidden id="local">
        <span class="eyebrow">1 of 2   ·   Local role</span>
        <h2 tabindex="-1"></h2>
        <p id="syntax"></p>
        <h3>Why two copies?</h3>
        <p>Multiplying a sum multiplies every addend. Each copy names the same scalar. Both belong to the numerator.</p>
        <div class="controls line"><button class="primary" id="deeper">See the source</button>
          <button id="close">Return to equation</button></div>
      </div>
      <div hidden id="origin">
        <span class="eyebrow">2 of 2   ·   Shared source</span>
        <h2 tabindex="-1">The distributive law</h2>
        <div class="rule" role="img" aria-label="a times the sum b plus c equals a times b plus a times c."></div>
        <p>Read the left side as “a times the quantity b plus c.” The parentheses specify the whole sum as the second factor.</p>
        <p class="note" id="trail"></p>
        <div class="controls line"><button class="primary" id="back">Back to role</button></div>
      </div>
    </section></div>`;
  const at = (s:string) => root.querySelector<HTMLElement>(s)!;
  const service = createKpReaderSemanticFocusService([...intent.sourceEntityIds,...intent.targetEntityIds]);
  let model: Topics, choices: Choice[];
  let address: ReturnType<Topics["save"]> | undefined;
  let refresh: (() => void) | undefined;
  let savedScroll = 0, leftOffset = 0;
  const player = slotView(at("#live"), (_p, poses, plan) => {
    model ??= factorTopics(plan);
    choices = model.available(poses);
    if (refresh && !address) {
      service.clear("pointer");
      service.clear("keyboard");
      refresh();
    }
  });
  const viewport = at(".motion-ink");
  const rule = layout({ row:[fractionStep.numerator,"=",fractionStep.distributed] });
  const image = draw(rule);
  const sourceIds = new Set(intent.sourceEntityIds);
  for (const [i,node] of [...image.children].entries()) {
    const id = rule.marks[i]!.occurrence;
    if (id && sourceIds.has(id)) node.classList.add("origin");
    if (id && intent.targetEntityIds.includes(id)) node.classList.add("descendant");
  }
  at(".rule").append(image);

  function level(next: "waiting"|"local"|"origin") {
    for (const id of ["waiting","local","origin"]) at("#"+id).hidden = id !== next;
    at("#equation").inert = next !== "waiting";
  }
  function open(index:number, via:"pointer"|"keyboard") {
    if (address) return;
    player.pause();
    const choice = choices[index]!;
    if (!choice.visible) return;
    savedScroll = window.scrollX;
    leftOffset = viewport.scrollLeft;
    address = model.save(choice,player.position(),window.scrollY);
    service.clear(via === "pointer" ? "keyboard" : "pointer");
    service.set(via,[choice.occurrence]);
    at("#local h2").textContent = choice.apart ? "The a in " + choice.name : "The common factor";
    const inFlight = choice.apart && address.progress < 1000;
    at("#syntax").textContent = (inFlight ? "This letter is still moving into place. " : "") + (choice.apart ?
      `In the ${index ? "second" : "first"} product, read ${choice.name} as “a times ${choice.other}.” Adjacent scalar letters mean multiplication here.` :
      "Read this a as the multiplier of the entire sum. Its place in the numerator stays the same even when the group lifts.");
    at("#trail").textContent = choice.apart ?
      `The a beside ${choice.other} comes from the a before the parentheses. Distribution leaves the denominator d + 1 unchanged.` :
      "The single a at the left supplies both multipliers on the right. Only the numerator changes.";
    at("#local").dataset["occurrence"] = choice.occurrence;
    level("local");
    at("#local h2").focus();
  }
  const targets = choices!.map(({role},i) => {
    const mark = viewport.querySelector<SVGElement>('[data-role="'+role+'"]')!;
    const control = button(at("#letters"),"",() => open(i,"keyboard"));
    mark.onpointerdown = () => { if (choices[i]!.visible) player.pause(); };
    mark.onclick = () => open(i,"pointer");
    return {mark,control};
  });
  refresh = () => {
    const focused = service.getSnapshot().objectRefs;
    targets.forEach(({mark,control},i) => {
      const {visible,occurrence,button:label} = choices[i]!;
      const selected = visible && focused.includes(occurrence);
      mark.style.pointerEvents = visible ? "visiblePainted" : "none";
      mark.classList.toggle("selected",selected);
      control.disabled = !visible;
      if (control.textContent !== label) control.textContent = label;
      control.setAttribute("aria-pressed",String(selected));
    });
  };
  const release = service.subscribe(refresh);
  refresh();

  function back() {
    if (!address) return;
    if (!at("#origin").hidden) {
      level("local");
      at("#deeper").focus();
      return;
    }
    const destination = model.locate(address);
    // Navigation in a definition cannot advance the lesson clock. Restore
    // the occurrence on its own track, including horizontal overflow.
    player.seek(address.progress/1000);
    level("waiting");
    viewport.scrollLeft = leftOffset;
    targets[choices.findIndex(c => c.instance === destination.instance)]!.control.focus({preventScroll:true});
    window.scrollTo({top:address.offset,left:savedScroll,behavior:"instant"});
    address = undefined;
    refresh?.();
  }
  at("#close").onclick = back;
  at("#back").onclick = back;
  at("#deeper").onclick = () => { level("origin"); at("#origin h2").focus(); };
  const escape = (event:KeyboardEvent) => {
    if (address && !event.defaultPrevented && event.key === "Escape") {
      event.preventDefault();
      back();
    }
  };
  document.addEventListener("keydown",escape);
  return {pause:player.pause,dispose() {
    document.removeEventListener("keydown",escape);
    player.dispose();
    release();
    service.dispose();
    for (const {mark} of targets) mark.onclick = mark.onpointerdown = null;
    for (const node of root.querySelectorAll("button")) node.onclick = null;
  }};
}
