import "katex/dist/katex.css";
import "./slot.css";
import { mountSlot } from "../ink.ts";
import { restored } from "../slot-motion.ts";
import { LayoutGap } from "../layout.ts";
import { fractionStep } from "../distribution.ts";

export function slotView(container: HTMLElement, onSample?: Parameters<typeof mountSlot>[3],
  display = true, step = fractionStep) {
  const raw = new URLSearchParams(location.search).get("at");
  if (raw !== null && (!/^\d{1,4}$/.test(raw) || Number(raw) > 1000))
    throw new LayoutGap("at", "Use a position from 0 to 1000.");
  const panel = document.createElement("details");
  panel.className = "slot-view";
  panel.open = true;
  panel.innerHTML = `<summary hidden>Equation controls</summary>
    <div class="motion-ink" role="img"></div>
    <input type="range" min="0" max="1000" aria-label="Move the numerator and distribute the factor">
    <div class="stops"></div>
    <div class="playback"><button type="button" class="play">Play</button>
      <button type="button" class="reverse">Reverse</button>
      <span class="reading note" aria-live="polite"></span></div>`;
  const [factor, sum] = step.source.factors;
  const a = factor.name, [b,c] = sum.terms.map(t => t.name);
  panel.querySelector(".motion-ink")!.setAttribute("aria-label",
    `y equals ${a} times the sum of ${b} and ${c} divided by d plus one, plus z. ` +
    `Distributing changes the numerator to ${a} ${b} plus ${a} ${c}. This requires d different from minus one.`);
  const player = mountSlot(panel, display, raw === null ? restored : Number(raw) / 1000, onSample, step);
  container.replaceChildren(panel);
  return player;
}
