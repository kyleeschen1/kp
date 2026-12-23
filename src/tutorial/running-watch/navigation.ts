import { enterReading } from "../reading-cards/stack.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { isWatchTarget, type WatchTarget } from "./attention.ts";
import { atCue, evidenceQuery, readEvidence, type Evidence, type Moment } from "./evidence.ts";
import type { ReadingView } from "./reader.ts";
import type { mountCloser } from "./closer.ts";
import type { ProductPlace, Study } from "./closer-score.ts";
import { watchAddress } from "./text.ts";

// Firefox can lose history.state on reload. Keep presentation out of
// both the exact versioned query and the evidence produced by Copy link.
export type EssayReading = "essay" | "caption" | "hybrid";
type WatchReading = "guided" | "return" | "theater" | "cinema" | EssayReading | undefined;
export type PassageReading = Exclude<WatchReading, EssayReading> | "essay";
export function watchReading(query: URLSearchParams, inspectionHash?: string): WatchReading {
  const name = inspectionHash === undefined ? query.get("attention")
    : inspectionHash.startsWith("#watch-") ? inspectionHash.slice(7) : undefined;
  return name === "guided" || name === "return" || name === "theater" || name === "cinema" ||
    name === "essay" || name === "caption" || name === "hybrid" ? name : undefined;
}

type Departure = { moment: Moment; offset: number; focus: string };

function readDeparture(value: unknown): Departure | undefined {
  if (!value || typeof value !== "object" || !("watchPlace" in value) || !value.watchPlace ||
      typeof value.watchPlace !== "object") return;
  const place = value.watchPlace;
  if (!("moment" in place) || !place.moment || typeof place.moment !== "object" ||
      !("cue" in place.moment) || typeof place.moment.cue !== "string" ||
      !("p" in place.moment) || typeof place.moment.p !== "number" ||
      !("offset" in place) || typeof place.offset !== "number" || !Number.isFinite(place.offset) ||
      !("focus" in place) || typeof place.focus !== "string" ||
      (!isWatchTarget(place.focus) && place.focus !== "more" && place.focus !== "why-area")) return;
  return { moment: atCue(place.moment.cue, place.moment.p), offset: place.offset, focus: place.focus };
}

export function watchNavigation(root: HTMLElement, views: ReadingView[], signal: AbortSignal,
  draw: () => void, fail: (error: unknown) => void, reading: WatchReading, closer?: ReturnType<typeof mountCloser>) {
  const doc = root.ownerDocument, win = doc.defaultView!, history = win.history;
  const prior = history.scrollRestoration;
  history.scrollRestoration = "manual";
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
  const turn = closer?.lift;
  function changeStudy(level: Study | undefined, update: () => void) {
    if (!turn) return update();
    turn(level, guard(update));
  }
  let active: { view: ReadingView; evidence: Evidence } | undefined;
  const viewAt = ({ cue }: Moment) => {
    const found = views.find(v => v.passage.cues.some(c => c.id === cue));
    if (!found) throw new RunningWatchGap("invalid-position", "Missing passage for this moment.");
    return found;
  };
  const position = (moment: Moment) => viewAt(moment).seek(moment.cue, moment.p);
  const move = (moment: Moment, offset = 0) => {
    const view = viewAt(moment);
    win.scrollTo(0, position(moment) + offset);
    draw();
    if (view.current().id !== moment.cue) {
      // A release paragraph may have become shorter since departure.
      win.scrollTo(0, position(moment));
      draw();
    }
    view.render(win.scrollY, reduced.matches, moment);
  };
  const readingUrl = (place: Departure) =>
    `${watchAddress}${reading ? "&attention=" + reading : ""}&cue=${place.moment.cue}&p=${place.moment.p}`;
  function isolate(view?: ReadingView) {
    for (const item of root.querySelectorAll<HTMLElement>(".rw-article > *")) item.inert = !!view && item !== view.element;
    doc.documentElement.toggleAttribute("data-watch-inspecting", !!view);
  }
  const finish = () => {
    if (!active) return;
    active.view.present(undefined);
    isolate();
    active = undefined;
  };
  function show(evidence: Evidence, push: boolean) {
    const url = `?${evidenceQuery(evidence)}${reading ? "#watch-" + reading : ""}`;
    const view = viewAt(evidence.origin);
    if (active?.view !== view) {
      finish();
      move(evidence.origin);
      isolate(view);
    }
    active = { view, evidence };
    view.present(evidence);
    if (push) history.pushState({ watchInspection: true }, "", url);
    else history.replaceState({ watchInspection: true }, "", url);
  }
  function enter(view: ReadingView, target: WatchTarget, focus: string) {
    const departure = view.departure();
    const moment = atCue(departure.moment.cue, departure.moment.p);
    const place = { moment, offset: departure.offset, focus };
    history.replaceState({ watchPlace: place }, "", readingUrl(place));
    show({ origin: moment, target, visit: { kind: "mark" } }, true);
    view.inquiry.focus();
  }
  function saveAreaDeparture(moment: Moment, offset: number) {
    const place = { moment, offset, focus: "why-area" };
    enterReading(history, { state: { watchPlace: place }, url: readingUrl(place) },
      { state: { watchWhy: true }, url: readingUrl(place) + "#why-area" });
  }
  function saveProductDeparture(place: ProductPlace) {
    // The reader can stop partway through gathering the two factors.
    // Store that offset on the parent entry, including for browser Back.
    enterReading(history, { state: { watchWhy: true, product: place }, url: "#why-area" },
      { state: { watchSeconds: true }, url: "#why-seconds" });
  }
  function restore() {
    // Between child cards the minute stays suspended. Re-entering the
    // document here would remeasure and repaint the very thing we retain.
    if (closer?.active() && reading === "essay") {
      if (win.location.hash === "#why-area") return closer.open(reduced.matches, "area", history.state?.product);
      if (win.location.hash === "#why-seconds") return closer.open(reduced.matches, "seconds");
    }
    const remeasure = closer && (!!active || closer.active());
    finish();
    if (closer?.active()) closer.close();
    if (remeasure) {
      // The width or font metrics may have changed during the excursion.
      // Recover the parent's semantic moment against the new measurements.
      for (const view of views) view.layout(win.innerHeight);
    }
    const query = new URLSearchParams(win.location.search);
    const evidence = readEvidence(query);
    if (evidence) {
      // A clean evidence link gets the same one-Back return as an in-page
      // selection. Refreshing an existing entry must not stack another one.
      const fresh = history.state?.watchInspection !== true;
      if (fresh) {
        const place = { moment: evidence.origin, offset: 0, focus: evidence.target };
        history.replaceState({ watchPlace: place }, "", readingUrl(place));
      }
      show(evidence, fresh);
      viewAt(evidence.origin).inquiry.focus();
      return;
    }
    const key = query.get("cue");
    if (key) {
      if (query.getAll("cue").length !== 1 || query.getAll("p").length > 1 || query.get("p")?.trim() === "")
        throw new RunningWatchGap("invalid-position", "Choose one cue and one reading position.");
      const moment = atCue(key, Number(query.get("p") ?? 0));
      const nested = reading === "essay" && win.location.hash === "#why-seconds";
      if (closer && (win.location.hash === "#why-area" || nested) && moment.cue === "minute") {
        // A fresh deep link needs both return destinations. Reloading an
        // existing entry must not insert extra copies of the parent.
        if (nested && !history.state?.watchSeconds) {
          saveAreaDeparture(moment, 0);
          saveProductDeparture({ step: "units", offset: 0 });
        } else if (!nested && !history.state?.watchWhy) saveAreaDeparture(moment, 0);
        move(moment);
        if (nested) closer.open(reduced.matches, "seconds");
        else closer.open(reduced.matches, "area", history.state?.product);
        return;
      }
      const place = readDeparture(history.state);
      if (place && place.moment.cue === moment.cue && place.moment.p === moment.p) {
        if (closer && place.focus === "why-area" && moment.cue === "minute") {
          const parent = viewAt(moment);
          const point = parent.atOffset(moment, place.offset);
          move(moment, point - position(moment));
          parent.pin.querySelector<HTMLElement>("button[data-why-area], p:not([aria-hidden]) [data-why-area]")!.focus({ preventScroll: true });
          return;
        }
        move(moment, place.offset);
        const pin = viewAt(moment).pin;
        const button = pin.querySelector<HTMLButtonElement>(`.rw-picks > [data-pick="${place.focus}"]:not([hidden])`) ??
          pin.querySelector<HTMLButtonElement>("button[data-choose]:not([hidden])") ??
          pin.querySelector<HTMLButtonElement>(".rw-picks > button:not([hidden])");
        button?.focus({ preventScroll: true });
      } else move(moment);
    }
  }
  function click(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const selected = event.target;
    const view = views.find(v => v.pin.contains(selected));
    if (!view) return;
    const button = selected.closest<HTMLElement>("button, a.rw-claim");
    if (button instanceof HTMLAnchorElement) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
    }
    if (closer?.active()) {
      if (!turn && button?.hasAttribute("data-study-return")) return history.back();
      if (button?.hasAttribute("data-why-seconds")) {
        const place = closer.productPlace();
        if (place) {
          saveProductDeparture(place);
          changeStudy("seconds", () => closer.open(reduced.matches, "seconds"));
        }
      }
      return;
    }
    if (!active) {
      if (closer && button?.hasAttribute("data-why-area") && view.current().id === "minute") {
        const { moment, offset } = view.departure();
        saveAreaDeparture(atCue("minute", moment.p), offset);
        changeStudy("area", () => closer.open(reduced.matches));
        return;
      }
      if (button?.hasAttribute("data-dismiss")) return view.inquiry.dismiss(true);
      const id = button?.dataset["pick"];
      if (id && isWatchTarget(id)) return enter(view, id, view.inquiry.choosing() ? "more" : id);
      if (button?.hasAttribute("data-choose") && view.inquiry.choosing()) return view.inquiry.dismiss(true);
      if (!button?.hasAttribute("data-choose") && !view.stage.contains(selected)) return;
      const target = view.inquiry.choose(view.current(), event);
      if (target) enter(view, target, target);
      return;
    }
    if (!(button instanceof HTMLButtonElement)) return;
    if (button.hasAttribute("data-resume")) return history.back();
    if (button.hasAttribute("data-copy")) {
      void view.inquiry.copy(new URL(`?${evidenceQuery(active.evidence)}`, win.location.origin).href);
      return;
    }
    const example = button.dataset["example"];
    if (example === "then" || example === "here" || button.hasAttribute("data-compare")) {
      show({ ...active.evidence, visit: { kind: "comparison",
        example: example === "then" ? "then" : "here",
        hundredths: active.evidence.visit.kind === "comparison" ? active.evidence.visit.hundredths : 100 } }, false);
      if (button.hidden) view.inquiry.focus();
    }
  }
  function adjust(event: Event) {
    if (active?.evidence.visit.kind !== "comparison" || !(event.target instanceof HTMLInputElement)
      || event.target.type !== "range") return;
    show({ ...active.evidence, visit: { ...active.evidence.visit, hundredths: event.target.valueAsNumber } }, false);
  }
  function keyboard(event: KeyboardEvent) {
    if (event.key === "Escape") {
      // A held Escape must never unwind past the main reading.
      if (active || (!turn && closer?.active())) {
        event.preventDefault();
        if (!event.repeat) history.back();
      }
      else for (const view of views) if (view.inquiry.choosing()) view.inquiry.dismiss(true);
    }
    if (active && event.key === "Tab") {
      const controls = [...active.view.pin.querySelectorAll<HTMLElement>("button,input")].filter(el => el.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (first && last && doc.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus({ preventScroll: true });
      }
    }
  }
  const guard = <Args extends unknown[]>(fn: (...args: Args) => void) => (...args: Args) => {
    try { fn(...args); } catch (err) { finish(); fail(err); }
  };
  root.addEventListener("click", guard(click), { signal });
  root.addEventListener("input", guard(adjust), { signal });
  win.addEventListener("keydown", guard(keyboard), { signal });
  win.addEventListener("popstate", guard(() => {
    const level = win.location.hash === "#why-area" ? "area"
      : win.location.hash === "#why-seconds" ? "seconds" : undefined;
    changeStudy(level, restore);
  }), { signal });
  signal.addEventListener("abort", () => {
    if (closer?.active()) closer.close();
    finish();
    history.scrollRestoration = prior;
  }, { once: true });
  restore();
  return {
    current() {
      if (active) return { moment: active.evidence.origin, offset: 0 };
      for (const view of views) {
        const reading = view.place(win.scrollY, reduced.matches);
        if (reading) return reading;
      }
      return undefined;
    },
    reflow({ moment, offset }: Pick<Departure, "moment" | "offset">) {
      // On phones the browser may change height while the reader scrolls.
      // Preserve unspent reading space as well as the normalized action.
      const view = viewAt(moment);
      win.scrollTo(0, view.atOffset(moment, offset));
      if (!active) view.render(win.scrollY, reduced.matches, moment);
    }
  };
}
