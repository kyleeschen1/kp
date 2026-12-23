import { mountInquiry } from "./inquiry.ts";
import { cancellationGuide } from "./guidance.ts";
import type { PassageReading } from "./navigation.ts";
import { mountReturn } from "./return.ts";
import type { mountTheater } from "./theater.ts";
import type { mountCinema } from "./cinema.ts";
import type { Evidence, Moment } from "./evidence.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { passageGeometry, type EssayPause } from "./passage.ts";
import { mountPlate, setText } from "./plate.ts";
import { watchFrame, type CueId, type Passage } from "./score.ts";

export function mountPassage(element: HTMLElement, passage: Passage, mode: PassageReading,
  lighting?: typeof mountTheater, compare?: typeof mountCinema) {
  const doc = element.ownerDocument;
  const pin = element.querySelector<HTMLElement>(".rw-pin")!;
  const group = pin.querySelector<HTMLElement>(".rw-group")!;
  const stage = pin.querySelector<HTMLElement>(".rw-stage")!;
  const cues = [...pin.querySelectorAll<HTMLElement>(".rw-cue")];
  // Keep the original cue boxes for scroll distance and font remeasurement.
  // Only the active reading enters the accessibility tree.
  const lead = mode ? doc.createElement("div") : undefined;
  if (lead) {
    lead.className = "rw-cue rw-guide";
    lead.hidden = true;
    lead.innerHTML = "<h3></h3><p></p>";
    pin.querySelector(".rw-prompts")!.append(lead);
  }
  const next = pin.querySelector<HTMLElement>(".rw-next")!;
  const direct = (mode === "return" || mode === "theater") && lead ? mountReturn(pin, lead) : undefined;
  const plate = mountPlate(stage, passage, mode === "guided");
  const inquiry = mountInquiry(pin, stage, plate, passage.id);
  if (mode === "theater" && !lighting)
    throw new RunningWatchGap("unsupported-motion", "The lit reading requires the bracket lighting adapter.");
  const theater = mode === "theater" ? lighting?.(pin) : undefined;
  const paired = mode === "cinema" || mode === "essay";
  const cinema = paired && lead ? compare?.(pin, lead) : undefined;
  if (paired && !cinema)
    throw new RunningWatchGap("unsupported-motion", "The cinematic reading requires the paired strips.");
  let ink: ReturnType<typeof plate.paint>;
  let viewing: Evidence | undefined;
  let current: ReturnType<typeof watchFrame> | undefined;
  const checkpoint = pin.querySelector<HTMLElement>('.rw-audible[role="status"]')!;
  let geometry: ReturnType<typeof passageGeometry>;
  let origin = 0;
  let previous = -1;
  let priorProgress = -1;
  let priorAverage = -1;
  let priorPause: EssayPause;
  let paintedPosition = 0;
  let restored: { moment: Moment; pos: number } | undefined;
  const seek = (id: CueId, p: number) => {
    if (!passage.cues.some(c => c.id === id)) throw new RunningWatchGap("invalid-position", id);
    return origin + geometry.seek(id, p);
  };
  const render = (pos: number, reduced: boolean, exact?: Moment) => {
    if (viewing) return;
    const y = pos - origin;
    const { id, index, p: normal, release, reading, pairing, average, pause } = geometry.sample(y, reduced);
    // A semantic address can fall between two scroll pixels. Preserve it
    // through the browser's pending scroll event until the reader moves.
    if (exact?.cue === id) restored = { moment: exact, pos };
    else if (restored?.pos !== pos || restored.moment.cue !== id) restored = undefined;
    const p = restored?.moment.p ?? normal;
    const changed = p !== priorProgress || previous !== index || priorAverage !== average || priorPause !== pause;
    if (changed) {
      const frame = watchFrame(id, p);
      const guide = lead && !cinema ? cancellationGuide(frame, !!direct) : undefined;
      if (index !== previous) {
        if (previous >= 0) cues[previous]!.setAttribute("aria-hidden", "true");
        if (lead && !cinema) {
          if (!guide && pin.hasAttribute("data-guided")) setText(checkpoint, "");
          lead.hidden = !guide;
          if (guide) {
            if (!direct) setText(lead.querySelector("h3")!, guide.question);
            setText(lead.querySelector("p")!, guide.detail ?? "");
          }
          pin.toggleAttribute("data-guided", !!guide);
        }
        if (!guide && !cinema) cues[index]!.removeAttribute("aria-hidden");
        const preview = id !== "setting" && (!guide || id === "cancel") && !(direct && id === "out");
        setText(next, preview ? passage.cues[index + 1]?.question ?? "" : "");
        const row = geometry.rows[index]!;
        pin.dataset["cue"] = id;
        pin.dataset["from"] = String(origin + row.start);
        pin.dataset["to"] = String(origin + row.end);
      }
      current = frame;
      inquiry.reading(frame);
      ink = plate.paint(frame, false, guide, average,
        pause === "recall" ? "recall" : mode === "essay" ? "rectangles" : undefined);
      if (cinema && lead) lead.hidden = false;
      else if (guide)
        setText(checkpoint, p === 1 && y >= 0 && y <= geometry.length
          ? [guide.description, guide.result].filter(Boolean).join(" ") : "");
      else if ((p === 1 || reduced && p > 0) && y >= 0 && y <= geometry.length)
        setText(checkpoint, stage.querySelector(".rw-answer")?.textContent ?? "");
      pin.dataset["progress"] = String(p);
      pin.dataset["time"] = String(frame.reading.end);
    }
    // Reading progresses with the native source held. Avoid repainting
    // the equation or rewriting the live region while the prose rises.
    if (direct && current) {
      const thought = direct(current, reading, index !== previous);
      theater?.paint(current, thought, release, ink, reduced);
    }
    if (cinema && current && (changed || id === "shared")) {
      const description = cinema(current, plate.scales(), pairing, average, reduced, pause);
      setText(checkpoint, p === 1 && average === 1 && y >= 0 && y <= geometry.length ? description : "");
    }
    pin.style.setProperty("--release", String(release));
    paintedPosition = pos;
    previous = index;
    priorProgress = p;
    priorAverage = average;
    priorPause = pause;
  };
  // Center the paper itself. The space above it belongs to the parent
  // question even when reading the minute with no parent exposed.
  function positionPin(viewport: number) {
    const inset = mode === "essay" && !pin.hasAttribute("data-placement")
      ? (viewport - group.offsetHeight) / 2 - group.offsetTop
      : (viewport - pin.offsetHeight) * .45;
    const top = Math.max(8, Math.round(inset));
    pin.style.top = `${top}px`;
    return top;
  }
  return {
    element, pin, stage, passage, inquiry, positionPin, fonts: plate.fonts,
    current() {
      if (!current) throw new RunningWatchGap("invalid-position", "The watch has no reading yet.");
      return current;
    },
    departure() {
      // Focusing a control can scroll the page before the next animation
      // frame. Pair the visible cue with the position that painted it.
      if (!current) throw new RunningWatchGap("invalid-position", "The watch has no reading yet.");
      const moment = { cue: current.id, p: current.p };
      return { moment, offset: paintedPosition - seek(current.id, current.p) };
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
      const essayHeight = mode === "essay" ? lead?.offsetHeight : undefined;
      const heights = cues.map(el => essayHeight ?? el.offsetHeight);
      geometry = passageGeometry(passage, heights, viewport, mode === "essay" ? "essay" : !!cinema);
      element.style.setProperty("--rw-travel", `${geometry.length}px`);
      const top = positionPin(viewport);
      origin = Math.round(element.getBoundingClientRect().top + doc.defaultView!.scrollY) - top;
      const localLabel = plate.measure();
      if (theater) theater.measure(plate.curve());
      else direct?.measure();
      lead?.querySelector("p")!.toggleAttribute("data-at-graph", localLabel);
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
    dispose() {
      theater?.dispose();
      plate.dispose();
    }
  };
}

export type ReadingView = ReturnType<typeof mountPassage>;
