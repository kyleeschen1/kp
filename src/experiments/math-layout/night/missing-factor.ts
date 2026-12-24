import { question, solution } from "./factor-card.ts";
import { button } from "./dom.ts";

export function mount(root: HTMLElement) {
  const prompt = question();
  root.innerHTML = `<div class="pairing">
    <section class="panel">
      <p class="eyebrow">On your own</p>
      <h2 class="line" id="prompt"></h2>
      <p class="line"><label for="guess">Your term and reasoning</label></p>
      <textarea style="width:100%;margin:10px 0;font:inherit;color:inherit;background:var(--paper);border:1px solid var(--muted);padding:10px"
        id="guess" rows="3" autocomplete="off" spellcheck="false"></textarea>
      <div class="controls"></div>
      <p class="note line">Self-check only. Your note stays on this page.</p>
    </section>
    <section class="panel" id="key"></section>
  </div>`;
  const at = (s:string) => root.querySelector<HTMLElement>(s)!;
  const title = at("#prompt");
  title.textContent = prompt.text;
  title.setAttribute("aria-label",prompt.spoken);
  const key = at("#key");
  function cover() {
    key.innerHTML = `<p class="eyebrow">A second test</p>
      <h2 class="line">Could a number fool you?</h2>
      <p class="line">Invent a wrong term for the blank. Find values that make it look right. Then change one value to expose the mistake.</p>`;
  }
  cover();
  let visible = false;
  const reveal = button(at(".controls"),"Reveal answer",() => {
    visible = !visible;
    reveal.textContent = visible ? "Hide answer" : "Reveal answer";
    reveal.setAttribute("aria-expanded",String(visible));
    if (!visible) return cover();
    const keyData = solution(prompt.ref);
    key.innerHTML = `<p class="eyebrow">Reference   ·   Distributive law</p>
      <h2 id="rule" class="line" tabindex="-1"></h2><p class="line" id="explain"></p>
      <h3 class="line" id="challenge"></h3><p id="compare"></p>
      <p class="note line">One counterexample rules out the shortcut. The two expressions agree when a = 1 or c = 0.</p>
      <p class="line"><a>Follow the a in the second product →</a></p>`;
    at("#rule").textContent = keyData.rule;
    at("#explain").textContent = `The missing term is ${keyData.answer}. Its a comes from outside the parentheses. Its c comes from the second addend.`;
    at("#challenge").textContent = "What about " + keyData.proposal + "?";
    const {coincidence:u, witness:v} = keyData;
    at("#compare").textContent = `Take b = ${u.b} and c = ${u.c}. At a = ${u.a} both give ${u.grouped}. At a = ${v.a}, the shortcut gives ${v.shortcut} and the original gives ${v.grouped}.`;
    at("#key a").setAttribute("href",keyData.source.href);
    at("#rule").focus();
  });
  reveal.className = "primary";
  reveal.setAttribute("aria-controls","key");
  reveal.setAttribute("aria-expanded","false");
  return {dispose(){reveal.onclick = null;}};
}
