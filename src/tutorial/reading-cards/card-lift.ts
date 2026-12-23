/** Move the real sheets. Measure on navigation only, after the document
 * has sought to its new reading. The playhead never waits for motion. */
export function cardLift(pin: HTMLElement, signal: AbortSignal) {
  const win = pin.ownerDocument.defaultView!;
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
  const faces = () => [...pin.querySelectorAll<HTMLElement>("[data-sheet]")];
  const animations = new Set<Animation>();
  let departing: HTMLElement | undefined;
  let restingY: number | undefined;
  function settle() {
    for (const animation of animations) animation.cancel();
    animations.clear();
    if (departing) {
      departing.hidden = true;
      delete departing.dataset["leaving"];
      departing = undefined;
    }
    restingY = undefined;
  }
  signal.addEventListener("abort", settle, { once: true });
  win.addEventListener("resize", settle, { signal });
  win.addEventListener("scroll", () => {
    if (restingY !== undefined && win.scrollY !== restingY) settle();
  }, { signal, passive: true });
  reduced.addEventListener("change", settle, { signal });

  return (destination: string | undefined, update: () => void) => {
    const prior = pin.dataset["card"];
    if (prior === destination || reduced.matches || pin.ownerDocument.hidden) {
      settle();
      return update();
    }
    // Sample interrupted motion before cancelling it. Reversing at any
    // point should start at the current pixels, even halfway through a lift.
    const before = new Map(faces().filter(el => !el.hidden).map(el => {
      const prose = getComputedStyle(el.querySelector(".rw-prompts")!);
      return [el, { rect: el.getBoundingClientRect(), opacity: getComputedStyle(el).opacity,
        ink: prose.visibility === "hidden" ? 0 : Number(prose.opacity) }];
    }));
    const previous = faces().find(el => !el.inert && !el.hidden);
    settle();
    update();
    if (signal.aborted) return;
    restingY = win.scrollY;
    const front = faces().find(el => !el.inert && !el.hidden);
    const entering = Number(front?.dataset["depth"]) > Number(previous?.dataset["depth"]);
    if (!entering && previous?.hidden) {
      departing = previous;
      departing.dataset["leaving"] = "";
      departing.hidden = false;
    }
    const x = Math.min(15, pin.clientWidth * .023);
    const y = Math.min(26, pin.clientHeight * .042);
    function play(node: HTMLElement, frames: Keyframe[]) {
      const animation = node.animate(frames, { duration: 310, easing: "ease-in-out" });
      animations.add(animation);
      animation.onfinish = () => {
        if (animations.delete(animation) && !animations.size) settle();
      };
    }
    for (const face of faces()) {
      if (face.hidden) continue;
      const from = before.get(face);
      const to = face.getBoundingClientRect();
      const dx = from ? from.rect.left - to.left : 0;
      const dy = from ? from.rect.top - to.top : 0;
      const start = { translate: `${dx}px ${dy}px`, opacity: from?.opacity ?? 0 };
      const rest = { translate: "0px 0px", opacity: 1 };
      if (face === departing) {
        play(face, [start, { translate: `${x}px ${dy + y}px`, opacity: 0, offset: .6 }, { opacity: 0 }]);
      } else if (!from) {
        play(face, [start, { opacity: 0, offset: .16 }, { translate: `${x}px ${y}px`, opacity: 1, offset: .5 }, rest]);
      } else if (dx || dy || from.opacity !== "1") {
        play(face, [start, rest]);
      }
      // Leave the paper visible but never superimpose two paragraphs.
      if (from && (entering ? face === previous : !face.inert)) {
        for (const part of face.querySelectorAll<HTMLElement>(":scope > :is(.rw-prompts, .rw-stage, .rw-tools, .rw-card-close)")) {
          play(part, entering
            ? [{ opacity: from.ink, visibility: "visible" }, { opacity: 0, offset: .24 }, { opacity: 0 }]
            : [{ opacity: from.ink }, { opacity: from.ink, offset: .55 }, { opacity: 1 }]);
        }
      }
    }
    const edge = pin.querySelector<HTMLElement>("[data-parent-card]")!;
    if (!edge.hidden) play(edge, [{ opacity: 0 }, { opacity: 1 }]);
    if (!entering) {
      const source = pin.querySelector<HTMLElement>(".rw-claim:focus");
      if (source) play(source, [{ backgroundColor: "var(--rw-faint)" }, { backgroundColor: "transparent" }]);
    }
  };
}
