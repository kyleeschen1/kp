import { mountTransport } from "../transport.ts";
import { LayoutGap } from "../layout-values.ts";
import "./timeline.css";

type Transport = Parameters<typeof mountTransport>[1];

export function timeline(container: HTMLElement, options: Omit<Transport, "initial"> & {
  label: string; initial?: number; readQuery?: boolean;
}) {
  const raw = options.readQuery === false ? null : new URLSearchParams(location.search).get("at");
  if (raw !== null && (!/^\d{1,4}$/.test(raw) || Number(raw) > 1000))
    throw new LayoutGap("at", "Use a position from 0 to 1000.");
  const panel = document.createElement("div");
  panel.className = "timeline";
  panel.innerHTML = `<input type="range" min="0" max="1000">
    <div class="stops"></div>
    <div class="controls">
      <button class="play">Play</button><button class="reverse">Reverse</button>
      <span class="reading note" aria-live="polite"></span>
    </div>`;
  const n = options.stops.length;
  panel.style.setProperty("--n", String(n));
  panel.querySelector("input")!.setAttribute("aria-label", options.label);
  container.replaceChildren(panel);
  return mountTransport(panel, { ...options, initial: raw === null ? options.initial ?? 0 : Number(raw) / 1000 });
}
