import { intervals } from "./intervals.ts";
import { createKpReaderTimelinePlaybackClock } from "../../reader/runtime/timeline-playback-clock.ts";

// The original slot and each opt-in study use one reader clock. Views
// consume the same normalized sample and never schedule their own frames.
export function mountTransport(panel: HTMLElement, options: {
  id: string; durationMs: number; initial: number; stops: readonly string[];
  intervalsMs?: readonly number[];
  // Every sample of a physical system is a valid reading at rest.
  continuousTime?: boolean;
  reading(beat: number): string;
  paint(progress: number): void;
}) {
  const { stops } = options;
  if (stops.length < 2) throw new Error("A timeline needs two endpoints.");
  const timing = intervals(stops.length,options.durationMs,options.intervalsMs);
  const clock = createKpReaderTimelinePlaybackClock({ id: options.id, durationMs: options.durationMs,
    initialProgress: timing.elapsed(options.initial) });
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const range = panel.querySelector("input")!;
  const play = panel.querySelector<HTMLButtonElement>(".play")!;
  const reverse = panel.querySelector<HTMLButtonElement>(".reverse")!;
  const status = panel.querySelector<HTMLElement>(".reading")!;
  const last = stops.length - 1;
  const ticks = 1000 % last === 0 ? 1000 : last * 1000;
  range.max = String(ticks);
  const discrete = () => reduced.matches && !options.continuousTime;
  const seek = (p: number) => clock.seek(timing.elapsed(discrete() ? Math.round(p * last) / last : p));
  const checkpoints = stops.map((name, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.onclick = () => seek(i / last);
    return button;
  });
  panel.querySelector(".stops")!.replaceChildren(...checkpoints);
  let direction: "forward" | "rewind" = "forward";
  let previousReading: string | undefined;
  let previousStop: number | undefined;
  const position = () => Math.round(timing.progress(clock.getSnapshot().progress) * ticks) / ticks;
  function controls() {
    const running = clock.getStatus() === "playing";
    play.textContent = reduced.matches ? "Next" : running && direction === "forward" ? "Pause" : "Play";
    reverse.textContent = reduced.matches ? "Back" : running && direction === "rewind" ? "Pause" : "Reverse";
    play.disabled = reduced.matches && position() === 1;
  }
  function render() {
    const p = position();
    const beat = p * last;
    if (reverse.disabled !== (p === 0)) reverse.disabled = p === 0;
    range.valueAsNumber = p * ticks;
    const label = options.reading(beat);
    if (previousReading !== label) {
      previousReading = label;
      status.textContent = label;
      range.setAttribute("aria-valuetext", label);
    }
    const stop = Number.isInteger(beat) ? beat : -1;
    if (previousStop !== stop) {
      previousStop = stop;
      checkpoints.forEach((button, i) => button.setAttribute("aria-pressed", String(i === stop)));
    }
    if (clock.getStatus() !== "playing") controls();
    options.paint(p);
  }
  function pause() {
    clock.pause();
    controls();
  }
  function move(next: typeof direction) {
    if (reduced.matches) {
      const step = next === "forward" ? 1 : -1;
      const beat = position() * last;
      seek(((step > 0 ? Math.floor(beat) : Math.ceil(beat)) + step) / last);
      return;
    }
    if (clock.getStatus() === "playing" && next === direction) return pause();
    if (next === "forward" && position() === 1) clock.seek(0);
    direction = next;
    clock.play({ direction, stopAt: direction === "forward" ? 1 : 0 });
    controls();
  }
  function motionPreference() {
    range.step = discrete() ? String(ticks / last) : "1";
    seek(position());
  }
  if (options.continuousTime) status.setAttribute("aria-live","off");
  clock.subscribe(render);
  motionPreference();
  reduced.addEventListener("change", motionPreference);
  play.onclick = () => move("forward");
  reverse.onclick = () => move("rewind");
  range.oninput = () => seek(range.valueAsNumber / ticks);
  if (panel instanceof HTMLDetailsElement) panel.ontoggle = () => { if (!panel.open) pause(); };
  return {
    pause, position, seek,
    dispose() {
      if (panel instanceof HTMLDetailsElement) panel.ontoggle = null;
      reduced.removeEventListener("change", motionPreference);
      play.onclick = reverse.onclick = range.oninput = null;
      checkpoints.forEach(button => { button.onclick = null; });
      clock.dispose();
    }
  };
}
