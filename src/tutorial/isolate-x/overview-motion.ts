import { lesson } from "./score.ts";

// The history change is synchronous. Only borrow ink for the trip when the
// two endpoints actually show the same section or the same completed step.
function measure(node: HTMLElement | null) {
  if (!node || node.getClientRects().length !== 1) return;
  const rect = node.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  return { node, rect };
}
type Mark = NonNullable<ReturnType<typeof measure>>;

function reading(paper: HTMLElement) {
  const heading = paper.querySelector<HTMLElement>("h2:not([hidden])");
  const cue = paper.dataset["cue"];
  // A reading-only pause borrows the next operation's source. At the
  // beginning of an actual operation, that source belongs to the prior row.
  const step = lesson.find(item => item.id === cue);
  const endpoint = step && !step.action ? "source"
    : paper.dataset["progress"] === "1" ? "target" : undefined;
  return {
    rect: paper.getBoundingClientRect(), cue,
    section: heading?.dataset["section"],
    settled: !heading || heading.style.opacity === "1",
    title: measure(paper.querySelector<HTMLElement>(
      "h2:not([hidden]) button > span, .rw-section-titles > button:not([hidden]) > span")),
    equation: endpoint ? measure(paper.querySelector<HTMLElement>(
      `[data-live="${endpoint}-native"] [data-endpoint="${endpoint}"] .katex-html`)) : undefined
  };
}

function outline(paper: HTMLElement) {
  const panel = paper.querySelector<HTMLElement>("#ix-outline")!;
  if (panel.inert || panel.getAnimations().length) return;
  const heading = panel.querySelector<HTMLElement>('summary[aria-current="location"]')!;
  const row = panel.querySelector<HTMLElement>('[aria-current="step"]')!;
  const bounds = panel.getBoundingClientRect();
  const chapter = heading.querySelector<HTMLElement>("[data-chapter]")!;
  function inside(node: HTMLElement | null, top: number) {
    const mark = measure(node);
    return mark && mark.rect.top >= top && mark.rect.bottom <= bounds.bottom ? mark : undefined;
  }
  return {
    cue: row.dataset["visit"], section: chapter.dataset["chapter"],
    title: inside(chapter, bounds.top),
    menu: measure(paper.querySelector<HTMLElement>("#ix-lesson span")),
    equation: inside(row.querySelector<HTMLElement>(".katex"), Math.max(bounds.top, heading.getBoundingClientRect().bottom))
  };
}

export function overviewMotion(pin: HTMLElement, main: HTMLElement, signal: AbortSignal) {
  const doc = pin.ownerDocument;
  const win = doc.defaultView!;
  const media = win.matchMedia("(prefers-reduced-motion: reduce)");
  const duration = 460;
  let trip: { opening: boolean; clock: Animation; clear: () => void } | undefined;
  function settle() {
    trip?.clear();
    trip = undefined;
  }
  signal.addEventListener("abort", settle, { once: true });
  media.addEventListener("change", settle, { signal });
  win.addEventListener("resize", settle, { signal });

  return function move(opening: boolean, update: () => void) {
    const previous = trip?.clock.currentTime;
    const reverse = trip && trip.opening !== opening && typeof previous === "number";
    settle();
    if (media.matches || doc.hidden) return update();

    const sheet = () => pin.querySelector<HTMLElement>('[data-sheet="reference"]')!;
    const before = opening ? reading(main) : undefined;
    const leaving = opening ? undefined : sheet();
    const outgoing = leaving && outline(leaving);
    update();
    if (signal.aborted) return;
    const page = before ?? reading(main);
    const reference = leaving ?? sheet();
    const index = opening ? outline(reference) : outgoing;
    // The stack already made the outgoing sheet inert. Leave it painted
    // at the same grid address just until the reverse transition finishes.
    if (leaving) leaving.hidden = false;
    const animations: Animation[] = [];
    const copies: HTMLElement[] = [];
    const input = new AbortController();
    const restingY = win.scrollY;
    const clear = () => {
      input.abort();
      for (const animation of animations) animation.cancel();
      for (const copy of copies) copy.remove();
      if (leaving) leaving.hidden = true;
    };
    function play(node: HTMLElement, frames: Keyframe[]) {
      const animation = node.animate(frames, {
        duration, direction: opening ? "normal" : "reverse", fill: "both", easing: "ease-in-out"
      });
      if (reverse) animation.currentTime = Math.max(0, duration - previous);
      animations.push(animation);
      return animation;
    }
    function carry(from: Mark | undefined, to: Mark | undefined, kind: "title" | "equation") {
      if (!from || !to) return;
      const a = from.rect, b = to.rect;
      if (a.top < 0 || a.bottom > win.innerHeight) return;
      // Copy only the small static landmark. The live compositor, its
      // semantic IDs and the real focusable controls stay in place.
      const copy = doc.createElement("div");
      copy.inert = true;
      copy.setAttribute("aria-hidden", "true");
      copy.dataset["landmark"] = kind;
      copy.append(to.node.cloneNode(true));
      Object.assign(copy.style, {
        position: "fixed", pointerEvents: "none", zIndex: "6", whiteSpace: "nowrap",
        left: b.left + "px", top: b.top + "px", height: b.height + "px",
        display: "flex", alignItems: "center", transformOrigin: "left center",
        fontWeight: getComputedStyle(to.node).fontWeight
      });
      pin.append(copy);
      copies.push(copy);
      const dx = a.left - b.left;
      const dy = a.top - b.top + (a.height - b.height) / 2;
      const scale = a.width / b.width;
      // The disclosure chevron belongs to the button and stays out of the trip.
      play(kind === "title" ? from.node.parentElement! : from.node, [{ opacity: 0 }, { opacity: 0 }]);
      play(to.node, [{ opacity: 0 }, { opacity: 0 }]);
      play(copy, [
        { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, color: getComputedStyle(from.node).color },
        { transform: "translate(0, 0) scale(1)", color: getComputedStyle(to.node).color, offset: .85 },
        { transform: "none", color: getComputedStyle(to.node).color }
      ]);
    }
    if (index && page.settled && page.cue === index.cue) {
      if (!page.section) carry(page.title, index.menu, "title");
      else if (page.section === index.section) carry(page.title, index.title, "title");
      carry(page.equation, index.equation, "equation");
    }

    const dy = page.rect.top - main.getBoundingClientRect().top;
    const clock = play(main, [
      { transform: `translateY(${dy}px) scale(1)`, opacity: 1 },
      { transform: "translateY(0) scale(.88)", opacity: 0, offset: .62 },
      { transform: "translateY(0) scale(.88)", opacity: 0 }
    ]);
    play(reference, [
      { transform: "scale(1.045)", opacity: 0 },
      { transform: "scale(1.045)", opacity: 0, offset: .27 },
      { transform: "scale(1)", opacity: 1 }
    ]);
    play(reference.querySelector<HTMLElement>(".rw-prompts")!, [
      { opacity: 0 }, { opacity: 0, offset: .52 }, { opacity: 1 }
    ]);
    if (opening) play(pin.querySelector<HTMLElement>("[data-parent-card]")!, [
      { opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }
    ]);
    trip = { opening, clock, clear };
    clock.onfinish = () => { if (trip?.clock === clock) settle(); };
    // Any interaction can immediately use the real destination. Never
    // project a landmark to a row that has since moved or been folded.
    for (const event of ["pointerdown", "keydown", "wheel", "input"])
      pin.addEventListener(event, e => {
        if (e instanceof KeyboardEvent && e.key === "Escape") return;
        if (e.target instanceof Element && e.target.closest("[data-study-return]")) return;
        settle();
      }, { capture: true, passive: true, signal: input.signal });
    win.addEventListener("scroll", () => {
      if (win.scrollY !== restingY) settle();
    }, { passive: true, signal: input.signal });
  };
}
