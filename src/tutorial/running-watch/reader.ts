import { RunningWatchGap } from "../ftc-running-watch.ts";
import { passageGeometry } from "./passage.ts";
import { mountPlate, setText } from "./plate.ts";
import { watchFrame, type CueId, type Passage } from "./score.ts";

export function mountPassage(element: HTMLElement, passage: Passage) {
  const doc = element.ownerDocument;
  const pin = element.querySelector<HTMLElement>(".rw-pin")!;
  const stage = pin.querySelector<HTMLElement>(".rw-stage")!;
  const cues = [...pin.querySelectorAll<HTMLElement>(".rw-cue")];
  const next = pin.querySelector<HTMLElement>(".rw-next")!;
  const plate = mountPlate(stage, passage);
  const checkpoint = pin.querySelector<HTMLElement>(".rw-audible")!;
  let geometry: ReturnType<typeof passageGeometry>;
  let origin = 0;
  let previous = -1;
  let priorProgress = -1;
  const render = (pos: number, reduced: boolean) => {
    const y = pos - origin;
    const { id, index, p, release } = geometry.sample(y, reduced);
    if (index !== previous) {
      if (previous >= 0) cues[previous]!.setAttribute("aria-hidden", "true");
      cues[index]!.removeAttribute("aria-hidden");
      setText(next, passage.cues[index + 1]?.question ?? "");
      const row = geometry.rows[index]!;
      pin.dataset["cue"] = id;
      pin.dataset["from"] = String(origin + row.start);
      pin.dataset["to"] = String(origin + row.end);
    }
    if (p !== priorProgress || previous !== index) {
      const frame = watchFrame(id, p);
      plate.paint(frame);
      if (p === 1 && y >= 0 && y <= geometry.length)
        setText(checkpoint, stage.querySelector(".rw-answer")?.textContent ?? "");
      pin.dataset["progress"] = String(p);
      pin.dataset["time"] = String(frame.reading.end);
    }
    pin.style.setProperty("--release", String(release));
    previous = index;
    priorProgress = p;
  };
  return {
    fonts: plate.fonts,
    layout(viewport: number) {
      const heights = cues.map(el => el.offsetHeight);
      geometry = passageGeometry(passage, heights, viewport);
      element.style.setProperty("--rw-travel", `${geometry.length}px`);
      const h = pin.offsetHeight;
      const top = Math.max(8, Math.round((viewport - h) * 0.45));
      pin.style.top = `${top}px`;
      origin = Math.round(element.getBoundingClientRect().top + doc.defaultView!.scrollY) - top;
      plate.measure();
      previous = -1;
      priorProgress = -1;
      for (const [i, cue] of cues.entries()) {
        cue.setAttribute("aria-hidden", "true");
        const row = geometry.rows[i]!;
        cue.dataset["watchCue"] = row.id;
        cue.dataset["start"] = String(origin + row.start);
        cue.dataset["end"] = String(origin + row.end);
      }
    },
    seek(id: CueId, p: number) {
      if (!passage.cues.some(c => c.id === id)) throw new RunningWatchGap("invalid-position", id);
      return origin + geometry.seek(id, p);
    },
    render,
    dispose: plate.dispose
  };
}
