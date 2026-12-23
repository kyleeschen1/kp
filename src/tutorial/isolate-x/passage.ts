import { cardReturns, centerPaper, enterReading, inlineClaim, retainedCards } from "../reading-cards/stack.ts";
import { AlgebraGap, lesson, balance, latex, type Cue } from "./score.ts";
import { lessonClock, type Place } from "./clock.ts";
import { overviewMotion } from "./overview-motion.ts";
import { referenceCard } from "./reference-card.ts";
import { symbolNote } from "./symbol-note.ts";
import { mountInspection } from "./inspect.ts";
import { isPoint, logReading, type Point } from "./pointing.ts";
import { mountSections } from "./sections.ts";
import { mountEquations } from "./notation.ts";
import { renderLatexToHtml } from "../../rendering/katex-adapter.ts";

function sheet(pin: HTMLElement, cues: readonly Cue[], child: boolean, signal: AbortSignal) {
  const doc = pin.ownerDocument;
  const paper = doc.createElement("div");
  paper.className = "rw-group";
  paper.dataset["sheet"] = child ? "balance" : "solve";
  paper.innerHTML = `<div class="rw-prompts" aria-live="polite" aria-atomic="true">
    <div class="rw-guide rw-cue"><div class="rw-essay-prose"></div></div>
  </div>
  <div class="rw-stage" data-equation-only aria-hidden="true"><div class="rw-notation"></div></div>
  <span class="rw-audible" role="status"></span>`;
  const audible = paper.querySelector<HTMLElement>(".rw-audible")!;
  const prose = paper.querySelector<HTMLElement>(".rw-essay-prose")!;
  const paragraphs = cues.map(cue => {
    const p = doc.createElement("p");
    p.setAttribute("aria-hidden", "true");
    p.inert = true;
    p.dataset["algebraCue"] = cue.id;
    p.textContent = cue.copy;
    const link = cue.claim && inlineClaim(p, cue.claim[0], "both sides", cue.claim[1]);
    prose.append(p);
    return { p, link };
  });
  const resume = child ? cardReturns(paper, prose, "the equation") : undefined;
  // The return belongs to the last paragraph. Reserve its space before
  // the exchange so showing it never displaces the preceding explanation.
  if (resume) {
    paragraphs.at(-1)!.p.append(resume);
    resume.hidden = false;
  }
  pin.append(paper);
  const clock = lessonClock(cues, doc.defaultView!.innerHeight);
  const headings = child ? undefined : mountSections(paper, clock);
  const notation = mountEquations(paper.querySelector(".rw-notation")!, clock);
  signal.addEventListener("abort", () => notation.dispose(), { once: true });
  let pair: { next: number; height: number } | undefined;
  function clearPair() {
    if (!pair) return;
    for (const i of [pair.next - 1, pair.next]) {
      const { p } = paragraphs[i]!;
      p.removeAttribute("data-exchanging");
      p.style.opacity = p.style.translate = "";
    }
    if (child) paper.style.removeProperty("--continue-opacity");
    pair = undefined;
  }
  let active = -1;
  let spoken = "";
  return {
    paper, clock, notation, paragraphs, clearPair, headings,
    paint(index: number, p: number, href: string, back: HTMLElement,
      handoff: ReturnType<typeof clock.sample>["prose"]) {
      const cue = cues[index]!;
      const item = paragraphs[index]!;
      if (active !== index) {
        if (prose.contains(doc.activeElement) || doc.activeElement === resume) {
          if (child) back.focus({ preventScroll: true });
          else paper.focus({ preventScroll: true });
        }
        if (active >= 0) {
          paragraphs[active]!.p.setAttribute("aria-hidden", "true");
          paragraphs[active]!.p.inert = true;
        }
        item.p.inert = false;
        item.p.removeAttribute("aria-hidden");
        active = index;
        paper.dataset["cue"] = cue.id;
      }
      const ending = handoff?.next === cues.length - 1;
      if (child) paper.toggleAttribute("data-continue", ending || index !== cues.length - 1);
      if (pair?.next !== handoff?.next) clearPair();
      if (handoff) {
        const { next, slide, mix } = handoff;
        const before = paragraphs[next - 1]!.p, after = paragraphs[next]!.p;
        if (!pair) {
          pair = { next, height: after.offsetHeight };
          before.toggleAttribute("data-exchanging", true);
          after.toggleAttribute("data-exchanging", true);
        }
        if (ending) paper.style.setProperty("--continue-opacity", String(1 - mix));
        const { height } = pair;
        const shift = (t: number) => `0 calc(${t * height}px + ${t * .75}em)`;
        before.style.translate = shift(-slide);
        after.style.translate = shift(1 - slide);
        before.style.opacity = String(1 - mix);
        after.style.opacity = String(mix);
      }
      if (item.link) item.link.href = href;
      paper.dataset["progress"] = String(p);
      notation.draw(index, p);
      // Announce a complete equation once per endpoint, never its transit ink.
      const line = cue.action && p < 1 ? cues[index - 1]!.line : cue.line;
      if (spoken !== line) {
        audible.innerHTML = renderLatexToHtml(latex(line), { output: "htmlAndMathml", throwOnError: true });
        spoken = line;
      }
    }
  };
}

export async function mountPassage(root: HTMLElement, address: string, signal: AbortSignal, fail: (e: unknown) => void) {
  const doc = root.ownerDocument, win = doc.defaultView!, history = win.history;
  const article = root.querySelector<HTMLElement>(".rw-article")!;
  const pin = article.querySelector<HTMLElement>(".rw-pin")!;
  const media = win.matchMedia("(prefers-reduced-motion: reduce)");
  const primary = sheet(pin, lesson, false, signal);
  primary.paper.tabIndex = -1;
  const cards = retainedCards(pin, primary.paper, signal);
  const overview = overviewMotion(pin, primary.paper, signal);
  const log = logReading(lesson);
  const inspection = mountInspection(pin, signal, media, log, cards, fail);
  const note = symbolNote(primary.paper, signal, log, (point, origin) => guard(() => inspect(point, origin)), fail);
  let child: ReturnType<typeof sheet> | undefined;
  let front = primary;
  let reference: ReturnType<typeof referenceCard> | undefined;
  const strip = doc.createElement("div");
  strip.className = "ix-visit";
  strip.hidden = true;
  strip.innerHTML = '<button>← Return</button><button>Continue here</button>';
  pin.append(strip);
  const [resume, stay] = strip.querySelectorAll("button");
  resume!.onclick = () => history.back();
  stay!.onclick = () => {
    if (!visible) return;
    history.replaceState({ equation: visible }, "", url(visible));
    strip.hidden = true;
    primary.paper.focus({ preventScroll: true });
  };
  const browsing = () => pin.dataset["card"] === "reference";
  let origin = 0;
  let frame = 0;
  let y = -1;
  let visible: Place | undefined;
  const prior = history.scrollRestoration;
  history.scrollRestoration = "manual";
  signal.addEventListener("abort", () => {
    history.scrollRestoration = prior;
    win.cancelAnimationFrame(frame);
  }, { once: true });
  const url = (place: Place) => address + "&cue=" + place.cue + "&p=" + place.p;
  function layout() {
    article.style.setProperty("--reading-distance", (browsing() || inspection.active ? 0 : front.clock.length) + "px");
    const top = centerPaper(pin, primary.paper, win.innerHeight);
    origin = Math.max(0, Math.round(pin.parentElement!.getBoundingClientRect().top + win.scrollY) - top);
  }
  function paint(exact?: Place) {
    if (browsing() || inspection.active) return;
    const local = Math.max(0, win.scrollY - origin);
    const { row, place, prose } = front.clock.sample(local);
    // A URL can name a fractional scroll pixel. Preserve the requested
    // pose until the user actually moves, including a queued scroll event.
    const saved = exact ?? (y === win.scrollY ? visible : undefined);
    const requested = saved?.cue === row.cue.id ? saved : place;
    visible = requested;
    y = win.scrollY;
    const p = media.matches ? Math.round(requested.p) : requested.p;
    if (front === primary) note.reading(row.cue, requested.p, p);
    front.headings?.paint(front.clock.seek(requested), media.matches);
    front.paint(row.index, p, url(requested) + "#both-sides", cards.back, media.matches ? undefined : prose);
  }
  function focusParent(place: Place) {
    const i = lesson.findIndex(cue => cue.id === place.cue);
    primary.paragraphs[i]?.link?.focus({ preventScroll: true });
  }
  function travel(place: Place) {
    win.scrollTo(0, origin + front.clock.seek(place));
    paint(place);
  }
  // Keep the exact parent in its own history entry. A destination replaces
  // the outline, so Back from a visit goes straight to the suspended frame.
  function parent(place: Place) {
    return { equation: place, visit: history.state?.visit };
  }
  function inspect(point: Point, origin: DOMRect) {
    if (front !== primary || browsing() || inspection.active || !visible) return;
    const cue = lesson.find(item => item.id === visible?.cue);
    if (!cue || log.position(cue, visible.p) === undefined) return;
    const path = url(visible);
    enterReading(history, { url: path, state: { ...parent(visible), focus: point } },
      { url: path + "#inspect-" + point, state: { equation: visible, inspection: point } });
    navigate(origin);
  }
  function openReference() {
    if (front !== primary || browsing()) return;
    paint();
    if (!visible) return;
    const path = url(visible);
    const opener = doc.activeElement;
    const focus = opener === resume ? "return" : opener === stay ? "stay"
      : opener?.matches(".rw-claim") ? "claim" : "title";
    const state = { ...parent(visible), focus, introY: win.scrollY < origin ? win.scrollY : undefined };
    enterReading(history, { url: path, state }, { url: path + "#lesson",
      state: { equation: visible, reference: history.state?.visit?.boundary ?? visible } });
    navigate();
  }
  function showReference(place: Place) {
    const boundary: Place = history.state?.reference ?? place;
    primary.clock.seek(boundary);
    if (!history.state?.reference) {
      enterReading(history, { url: url(place), state: { equation: place, focus: "title" } },
        { url: url(place) + "#lesson", state: { equation: place, reference: boundary } });
    }
    reference?.paper.remove();
    reference = referenceCard(pin, boundary, place, (cue, landing) => guard(() => {
      const destination = {
        cue: cue.id, p: landing === "result" ? 1 : 0, offset: primary.clock.readingOffset(cue)
      };
      const visit = { boundary, from: place.cue };
      history.replaceState({ equation: destination, visit }, "", url(destination));
      if (landing === "both-sides") {
        restore();
        remember(destination);
        cards.lift("balance", visitBalance);
      } else navigate();
    }));
    cards.show([reference.paper], "Close reference", "Back · " + lesson.find(c => c.id === place.cue)!.label);
    article.setAttribute("data-visiting", "");
    layout();
    win.scrollTo(0, 0);
    reference.open();
  }
  function remember(place: Place) {
    const path = url(place);
    enterReading(history, { url: path, state: parent(place) },
      { url: path + "#both-sides", state: { balance: true, equation: place } });
  }
  function visitBalance() {
    strip.hidden = true;
    child ??= sheet(pin, balance, true, signal);
    front = child;
    cards.show([child.paper], "Back to the equation", "Why subtract from both sides?");
    article.setAttribute("data-visiting", "");
    layout();
    win.scrollTo(0, 0);
    visible = undefined;
    paint();
    cards.back.focus({ preventScroll: true });
  }
  function restore() {
    const query = new URLSearchParams(win.location.search);
    const cue = query.get("cue") ?? "factor";
    const p = Number(query.get("p") ?? 0);
    const state = history.state?.equation;
    const nested = win.location.hash === "#both-sides";
    const target = lesson.find(item => item.id === cue);
    if (!target || (nested && !target.claim) || query.getAll("cue").length > 1 ||
        query.getAll("p").length > 1 || query.get("p")?.trim() === "" || (!target.action && p !== 0))
      throw new AlgebraGap("invalid-position", "This link does not identify an equation in the reading.");
    const offset = state?.cue === cue && state.p === p && Number.isFinite(state.offset)
      ? state.offset : primary.clock.readingOffset(target);
    const place = { cue, p, offset };
    primary.clock.seek(place);
    const hash = win.location.hash;
    const point = hash.startsWith("#inspect-") ? hash.slice("#inspect-".length) : undefined;
    const outline = hash === "#lesson";
    note.dismiss();
    inspection.clear();
    const from = lesson.find(c => c.id === history.state?.visit?.from);
    strip.hidden = !from || nested || outline;
    if (from) resume!.setAttribute("aria-label", "Return · " + from.label);
    if (!nested || front === primary) {
      front = primary;
      cards.show([]);
      article.removeAttribute("data-visiting");
      layout();
      if (Number.isFinite(history.state?.introY)) {
        win.scrollTo(0, Math.min(origin, history.state.introY));
        paint(place);
      } else if (query.has("cue")) travel(place);
      else paint();
      if (outline) return showReference(place);
      if (point !== undefined) {
        const progress = log.position(target, p);
        if (!isPoint(point) || progress === undefined)
          throw new AlgebraGap("invalid-position", "This symbol is outside the logarithm step.");
        if (history.state?.inspection !== point) {
          enterReading(history, { url: url(place), state: { equation: place, focus: point } },
            { url: url(place) + hash, state: { equation: place, inspection: point } });
        }
        strip.hidden = true;
        article.setAttribute("data-visiting", "");
        inspection.open(point, progress);
        layout();
        win.scrollTo(0, 0);
        return;
      }
      if (!nested) {
        if (isPoint(history.state?.focus)) note.focus(history.state.focus);
        else if (history.state?.focus === "return") resume!.focus({ preventScroll: true });
        else if (history.state?.focus === "stay") stay!.focus({ preventScroll: true });
        else if (history.state?.focus === "title")
          primary.paper.querySelector<HTMLElement>(".rw-section-titles > button:not([hidden]), h2:not([hidden]) button")
            ?.focus({ preventScroll: true });
        else if (target.claim) focusParent(place);
        else if (from) primary.paper.focus({ preventScroll: true });
      }
    }
    if (nested) {
      if (!history.state?.balance) remember(place);
      visitBalance();
    }
  }
  function guard(fn: () => void) {
    if (signal.aborted) return;
    try { fn(); } catch (cause) { fail(cause); }
  }
  function resize() {
    guard(() => {
      const saved = visible;
      const reading = win.scrollY >= origin;
      primary.clearPair();
      child?.clearPair();
      primary.notation.invalidate();
      child?.notation.invalidate();
      layout();
      note.dismiss();
      inspection.refresh();
      if (inspection.active) return;
      if (browsing()) return;
      if (saved && reading) travel(saved);
      else paint();
    });
  }
  pin.getBoundingClientRect();
  await doc.fonts.ready;
  if (signal.aborted) return;
  restore();
  primary.notation.fonts.subscribe(resize);
  media.addEventListener("change", resize, { signal });
  win.addEventListener("resize", resize, { signal });
  win.addEventListener("scroll", () => {
    if (!frame) frame = win.requestAnimationFrame(() => { frame = 0; guard(() => paint()); });
  }, { passive: true, signal });
  win.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === "Escape" && (inspection.active || !strip.hidden)) {
      event.preventDefault();
      history.back();
    } else if (event.key.toLowerCase() === "c" && front === primary && !browsing() && !inspection.active) {
      event.preventDefault();
      guard(openReference);
    }
  }, { signal });
  pin.addEventListener("click", event => {
    if (event.target instanceof Element && event.target.closest("[data-open-lesson]")) return guard(openReference);
    if (!(event.target instanceof Element) || !event.target.closest(".rw-claim") || front !== primary ||
        event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    guard(() => {
      if (!visible || !lesson.find(cue => cue.id === visible?.cue)?.claim) return;
      remember(visible);
      cards.lift("balance", visitBalance);
    });
  }, { signal });
  function navigate(origin?: DOMRect) {
    const hash = win.location.hash;
    if (hash === "#lesson" && !browsing()) {
      // Finish any departing claim before measuring the reading.
      cards.lift(undefined, () => overview(true, restore));
    } else if (browsing() && hash !== "#lesson") overview(false, restore);
    else if (inspection.active || hash.startsWith("#inspect-"))
      inspection.lift(hash.startsWith("#inspect-") ? "symbol" : undefined, restore, origin);
    else cards.lift(hash === "#both-sides" ? "balance" : undefined, restore);
  }
  win.addEventListener("popstate", () => guard(navigate), { signal });
}
