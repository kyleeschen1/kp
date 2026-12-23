import { cardReturns, centerPaper, enterReading, inlineClaim, retainedCards } from "../reading-cards/stack.ts";
import { AlgebraGap, lesson, balance, latex, type Cue } from "./score.ts";
import { lessonClock, type Place } from "./clock.ts";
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
  let child: ReturnType<typeof sheet> | undefined;
  let front = primary;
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
    article.style.setProperty("--reading-distance", front.clock.length + "px");
    const top = centerPaper(pin, primary.paper, win.innerHeight);
    origin = Math.max(0, Math.round(pin.parentElement!.getBoundingClientRect().top + win.scrollY) - top);
  }
  function paint(exact?: Place) {
    const local = Math.max(0, win.scrollY - origin);
    const { row, place, prose } = front.clock.sample(local);
    // A URL can name a fractional scroll pixel. Preserve the requested
    // pose until the user actually moves, including a queued scroll event.
    const saved = exact ?? (y === win.scrollY ? visible : undefined);
    const requested = saved?.cue === row.cue.id ? saved : place;
    visible = requested;
    y = win.scrollY;
    const p = media.matches ? Math.round(requested.p) : requested.p;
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
  function remember(place: Place) {
    const path = url(place);
    enterReading(history, { url: path, state: { equation: place } },
      { url: path + "#both-sides", state: { balance: true } });
  }
  function visit() {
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
    if (!nested || front === primary) {
      front = primary;
      cards.show([]);
      article.removeAttribute("data-visiting");
      layout();
      if (query.has("cue")) travel(place);
      else paint();
      if (!nested && target.claim) focusParent(place);
    }
    if (nested) {
      if (!history.state?.balance) remember(place);
      visit();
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
  pin.addEventListener("click", event => {
    if (!(event.target instanceof Element) || !event.target.closest(".rw-claim") || front !== primary ||
        event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    guard(() => {
      if (!visible || !lesson.find(cue => cue.id === visible?.cue)?.claim) return;
      remember(visible);
      cards.lift("balance", visit);
    });
  }, { signal });
  win.addEventListener("popstate", () => guard(() => {
    cards.lift(win.location.hash === "#both-sides" ? "balance" : undefined, restore);
  }), { signal });
}
