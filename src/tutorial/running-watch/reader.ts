import { mountInquiry } from "./inquiry.ts";
import type { Evidence, Moment } from "./evidence.ts";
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
  const inquiry = mountInquiry(pin, stage, plate, passage.id);
  let viewing: Evidence | undefined;
  let current: ReturnType<typeof watchFrame> | undefined;
  const checkpoint = pin.querySelector<HTMLElement>(".rw-audible")!;
  let geometry: ReturnType<typeof passageGeometry>;
  let origin = 0;
  let previous = -1;
  let priorProgress = -1;
  let restored: { moment: Moment; pos: number } | undefined;
  const seek = (id: CueId, p: number) => {
    if (!passage.cues.some(c => c.id === id)) throw new RunningWatchGap("invalid-position", id);
    return origin + geometry.seek(id, p);
  };
  const render = (pos: number, reduced: boolean, exact?: Moment) => {
    if (viewing) return;
    const y = pos - origin;
    const { id, index, p: normal, release } = geometry.sample(y, reduced);
    // A semantic address can fall between two scroll pixels. Preserve it
    // through the browser's pending scroll event until the reader moves.
    if (exact?.cue === id) restored = { moment: exact, pos };
    else if (restored?.pos !== pos || restored.moment.cue !== id) restored = undefined;
    const p = restored?.moment.p ?? normal;
    if (index !== previous) {
      if (previous >= 0) cues[previous]!.setAttribute("aria-hidden", "true");
      cues[index]!.removeAttribute("aria-hidden");
      setText(next, id === "setting" ? "" : passage.cues[index + 1]?.question ?? "");
      const row = geometry.rows[index]!;
      pin.dataset["cue"] = id;
      pin.dataset["from"] = String(origin + row.start);
      pin.dataset["to"] = String(origin + row.end);
    }
    if (p !== priorProgress || previous !== index) {
      const frame = watchFrame(id, p);
      current = frame;
      inquiry.reading(frame);
      plate.paint(frame);
      if ((p === 1 || reduced && p > 0) && y >= 0 && y <= geometry.length)
        setText(checkpoint, stage.querySelector(".rw-answer")?.textContent ?? "");
      pin.dataset["progress"] = String(p);
      pin.dataset["time"] = String(frame.reading.end);
    }
    pin.style.setProperty("--release", String(release));
    previous = index;
    priorProgress = p;
  };
  return {
    element, pin, stage, passage, inquiry, fonts: plate.fonts,
    current() {
      if (!current) throw new RunningWatchGap("invalid-position", "The watch has no reading yet.");
      return current;
    },
    place(pos: number, reduced: boolean) {
      if (pos < origin || pos >= origin + geometry.length) return;
      const sample = geometry.sample(pos - origin, reduced);
      const moment = restored?.pos === pos && restored.moment.cue === sample.id
        ? restored.moment : { cue: sample.id, p: sample.p };
      return { moment, offset: pos - seek(moment.cue, moment.p) };
    },
    present(e: Evidence | undefined) {
      viewing = e;
      if (e) inquiry.present(e);
      else {
        if (current) inquiry.reading(current);
        priorProgress = -1;
      }
    },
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
      if (viewing) inquiry.present(viewing);
      for (const [i, cue] of cues.entries()) {
        cue.setAttribute("aria-hidden", "true");
        const row = geometry.rows[i]!;
        cue.dataset["watchCue"] = row.id;
        cue.dataset["start"] = String(origin + row.start);
        cue.dataset["end"] = String(origin + row.end);
      }
    },
    seek,
    atOffset(moment: Moment, offset: number) {
      const start = seek(moment.cue, moment.p);
      const row = geometry.rows.find(entry => entry.id === moment.cue)!;
      return Math.max(origin + row.top, Math.min(start + offset, origin + row.bottom - 1));
    },
    render,
    dispose: plate.dispose
  };
}

export type ReadingView = ReturnType<typeof mountPassage>;
