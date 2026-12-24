import "katex/dist/katex.css";
import "./slot.css";

export function slotPanel() {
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
  return panel;
}
