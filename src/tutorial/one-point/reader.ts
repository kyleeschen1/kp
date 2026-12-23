import "../running-watch/plate.css";
import { renderLatexToHtml } from "../../rendering/katex-adapter.ts";
import { tex } from "./formulas.ts";
import "./stage.css";
import { centerPaper, enterReading, inlineClaim, retainedCards } from "../reading-cards/stack.ts";
import { mountInspection } from "../isolate-x/inspect.ts";
import { acts, explanation, link, story, timeline, type Place, type Settings } from "./score.ts";
import { GrowthGap } from "./model.ts";
import { frame } from "./frame.ts";
import { inverse } from "./notation.ts";
import { mountStage } from "./stage.ts";

export async function readGrowth(root: HTMLElement, options: Settings, signal: AbortSignal, reflect: () => void, fail: (e: unknown) => void) {
  const doc = root.ownerDocument, win = doc.defaultView!, history = win.history;
  const media = win.matchMedia("(prefers-reduced-motion: reduce)");
  const article = root.querySelector("article")!, pin = article.querySelector<HTMLElement>(".rw-pin")!;
  const sequence = story(options.start, options.route);
  const paper = doc.createElement("div");
  paper.className = "rw-group";
  paper.dataset["sheet"] = "growth";
  paper.innerHTML = `<div class="rw-prompts"><h2></h2>
    <div class="rw-guide rw-cue"><div class="rw-essay-prose"></div></div></div>
    <div class="rw-stage"></div><span class="rw-audible"></span>`;
  pin.append(paper);
  const title = paper.querySelector("h2")!, audible = paper.querySelector("span")!;
  const cards = retainedCards(pin, paper, signal);
  const inspection = mountInspection(pin, signal, media, inverse, cards, fail, {
    question: "Find the year",
    copy: "Try a smaller example. What power of 2 gives 16? Four factors of 2 do it, so x is 4. In our growth problem, t plays the part of x. The base is r, and the target is 2."
  });
  let claim: HTMLAnchorElement | undefined;
  const paragraphs = sequence.map(beat => {
    const p = doc.createElement("p");
    p.textContent = beat.copy;
    if (beat.id === "decade") {
      for (const [rate, color] of [["2%", "--rw-in"], ["3%", "--rw-out"]] as const) {
        const tail = p.lastChild!;
        const [before, after] = tail.textContent!.split(rate);
        const mark = doc.createElement("span");
        mark.style.color = "var(" + color + ")";
        mark.textContent = rate;
        tail.replaceWith(before!, mark, after!);
      }
    }
    if (beat.id === "log") {
      const [before, after] = beat.copy.split("logarithm");
      claim = inlineClaim(p, before!, "logarithm", after!);
    }
    paper.querySelector(".rw-essay-prose")!.append(p);
    return p;
  });
  function guard(run: () => void) {
    if (!signal.aborted) try { run(); } catch (e) { fail(e); }
  }
  const stage = mountStage(paper.querySelector(".rw-stage")!, options, signal, () => guard(() => {
    const path = link(options, "try");
    history.replaceState({}, "", path);
    reflect();
    for (const anchor of article.querySelectorAll<HTMLAnchorElement>('a[href*="lesson=one-point"]:not(.rw-claim)')) {
      const url = new URL(anchor.href);
      url.searchParams.set("years", String(options.years));
      url.searchParams.set("lens", options.lens);
      anchor.href = url.href;
    }
    paint();
  }));
  let clock = timeline(sequence, win.innerHeight);
  let origin = 0, y = -1, raf = 0;
  let visible: Place | undefined;
  const restoration = history.scrollRestoration;
  history.scrollRestoration = "manual";
  signal.addEventListener("abort", () => {
    win.cancelAnimationFrame(raf);
    stage.notation?.dispose();
    history.scrollRestoration = restoration;
  }, { once: true });

  function layout() {
    clock = timeline(sequence, win.innerHeight);
    article.toggleAttribute("data-visiting", inspection.active);
    article.style.setProperty("--reading-distance", (inspection.active ? 0 : clock.length) + "px");
    const top = centerPaper(pin, paper, win.innerHeight);
    origin = Math.max(0, Math.round(pin.parentElement!.getBoundingClientRect().top + win.scrollY) - top);
  }
  function paint(exact?: Place) {
    if (inspection.active) return;
    const { row, place, exchange } = clock.sample(win.scrollY - origin);
    const saved = exact ?? (win.scrollY === y ? visible : undefined);
    visible = saved?.cue === place.cue ? saved : place;
    y = win.scrollY;
    const p = media.matches ? Math.round(visible.p) : visible.p;
    paper.dataset["cue"] = visible.cue;
    paper.dataset["progress"] = String(p);
    paper.toggleAttribute("data-continue", visible.cue !== "try");
    const swap = media.matches ? undefined : exchange;
    for (const [i, paragraph] of paragraphs.entries()) {
      const active = row.index === i;
      const moving = swap && (i === swap.next || i === swap.next - 1);
      if (!active && paragraph.inert && !moving && !paragraph.hasAttribute("data-exchanging")) continue;
      paragraph.inert = !active;
      if (active) paragraph.removeAttribute("aria-hidden");
      else paragraph.setAttribute("aria-hidden", "true");
      paragraph.toggleAttribute("data-exchanging", !!moving);
      paragraph.style.opacity = moving ? String(i === swap.next ? swap.mix : 1 - swap.mix) : "";
      paragraph.style.translate = moving ? "0 " + ((i === swap.next ? 1 - swap.shift : -swap.shift) * 20) + "px" : "";
    }
    if (title.textContent !== acts[row.beat.act]) title.textContent = acts[row.beat.act];
    title.style.opacity = swap && sequence[swap.next]!.act !== sequence[swap.next - 1]!.act ? String(Math.abs(2 * swap.mix - 1)) : "";
    const key = row.beat.id + "-" + options.years;
    if (audible.dataset["at"] !== key) {
      audible.dataset["at"] = key;
      audible.textContent = explanation(row.beat, options);
      const equation = tex(row.beat);
      if (equation) audible.insertAdjacentHTML("beforeend", renderLatexToHtml(equation,
        { output: "htmlAndMathml", throwOnError: true }));
    }
    if (claim && visible.cue === "log") claim.href = link(options, "log", visible.p) + "#algebra";
    stage.draw(frame({ cue: visible.cue, p }, options));
  }
  function travel(place: Place) {
    win.scrollTo(0, origin + clock.locate(place.cue, place.p).position + place.offset);
    paint(place);
  }
  function enter(place: Place) {
    const path = link(options, place.cue, place.p);
    enterReading(history, { url: path, state: { place } }, { url: path + "#algebra", state: { study: true, place } });
  }
  function visit(box?: DOMRect) {
    inspection.lift("symbol", () => {
      inspection.open("unknown", 0);
      layout();
      win.scrollTo(0, 0);
    }, box);
  }
  function restore() {
    const query = new URLSearchParams(win.location.search);
    const cue = query.get("cue");
    if (win.location.hash === "#algebra" && cue !== "log")
      throw new GrowthGap("invalid-position", "Open the algebra example at the logarithm.");
    const place = cue ? { cue: clock.locate(cue, Number(query.get("p") ?? 1)).beat.id,
      p: Number(query.get("p") ?? 1), offset: Number(history.state?.place?.offset) || 0 } : undefined;
    const study = win.location.hash === "#algebra";
    const returning = inspection.active;
    inspection.lift(undefined, () => {
      inspection.clear();
      cards.show([]);
      layout();
      if (place) travel(place);
      else paint();
      if (returning) claim?.focus({ preventScroll: true });
    });
    if (study && place) {
      if (!history.state?.study) enter(place);
      visit();
    }
  }
  claim?.addEventListener("click", e => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    guard(() => {
      if (!visible || visible.cue !== "log") return;
      enter(visible);
      visit(claim!.getBoundingClientRect());
    });
  }, { signal });
  function resize() {
    guard(() => {
      const reading = win.scrollY >= origin && win.scrollY <= origin + clock.length;
      stage.resize();
      inspection.refresh();
      layout();
      if (inspection.active) return;
      if (visible && reading) travel(visible);
      else paint();
    });
  }
  pin.getBoundingClientRect();
  await doc.fonts.ready;
  if (signal.aborted) return;
  stage.resize();
  restore();
  stage.notation?.fonts.subscribe(resize);
  win.addEventListener("resize", resize, { signal });
  media.addEventListener("change", resize, { signal });
  win.addEventListener("popstate", () => guard(restore), { signal });
  win.addEventListener("scroll", () => {
    if (!raf) raf = win.requestAnimationFrame(() => { raf = 0; guard(() => paint()); });
  }, { signal, passive: true });
}
