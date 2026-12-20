import type { Study } from "./closer-score.ts";

/** Take a short-lived picture of the departing face, never a second live
 * graph. History and the watch still own the two endpoints of the move. */
export function cardLift(pin: HTMLElement, signal: AbortSignal) {
  const doc = pin.ownerDocument, win = doc.defaultView!, root = doc.documentElement;
  const face = pin.querySelector<HTMLElement>(".rw-group")!;
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
  let current: ViewTransition | undefined;
  let restingY: number | undefined;
  let accent: Animation | undefined;
  function release() {
    current = undefined;
    restingY = undefined;
    face.style.removeProperty("view-transition-name");
    root.removeAttribute("data-watch-lift");
    root.style.removeProperty("--watch-origin");
  }
  function cancel() {
    accent?.cancel();
    if (!current) return;
    current.skipTransition();
    release();
  }
  signal.addEventListener("abort", cancel, { once: true });
  // Skipping still commits the requested change. A new navigation, on
  // the other hand, supersedes a pending capture entirely.
  const skip = () => {
    current?.skipTransition();
    accent?.cancel();
  };
  win.addEventListener("resize", skip, { signal });
  win.addEventListener("scroll", () => {
    // The navigation itself seeks to the new reading. Only subsequent
    // scrolling should dismiss the snapshot and expose the live clock.
    if (restingY !== undefined && win.scrollY !== restingY) skip();
  }, { signal, passive: true });
  win.addEventListener("wheel", skip, { signal, passive: true });
  win.addEventListener("touchmove", skip, { signal, passive: true });
  reduced.addEventListener("change", skip, { signal });

  return (destination: Study | undefined, update: () => void) => {
    cancel();
    const prior = pin.dataset["card"];
    if (prior === destination || reduced.matches || doc.hidden) return update();
    const entering = !prior || destination === "seconds";
    const nested = prior === "seconds" || destination === "seconds";
    const source = pin.querySelector<HTMLButtonElement>(nested ? "[data-why-seconds]" : "[data-why-area]")!;
    const anchor = entering ? source.getBoundingClientRect() : face.getBoundingClientRect();
    const highlight = () => {
      if (entering || reduced.matches || !source.getClientRects().length) return;
      accent = source.animate([
        { backgroundColor: "var(--rw-faint)", borderRadius: ".3rem" },
        { backgroundColor: "transparent", borderRadius: ".3rem" }
      ], { duration: 530, easing: "ease-out" });
    };
    if (!doc.startViewTransition) {
      update();
      accent = face.animate([
        { transform: entering ? "translate(4px, 10px)" : "translate(-4px, -10px)" },
        { transform: "none" }
      ], { duration: 200, easing: "ease-out" });
      if (!entering) accent.onfinish = highlight;
      return;
    }
    root.dataset["watchLift"] = entering ? "open" : "return";
    face.style.viewTransitionName = entering ? "watch-parent" : "watch-front";
    const transition = doc.startViewTransition(() => {
      if (current !== transition || signal.aborted) return;
      update();
      if (signal.aborted) return;
      restingY = win.scrollY;
      face.style.viewTransitionName = entering ? "watch-front" : "watch-parent";
      const sheet = entering ? face.getBoundingClientRect() : anchor;
      const button = entering ? anchor : source.getBoundingClientRect();
      const x = button.left + button.width / 2 - sheet.left;
      const y = button.top + button.height / 2 - sheet.top;
      root.style.setProperty("--watch-origin", `${x}px ${y}px`);
    });
    current = transition;
    // A skipped capture rejects ready, but still commits the navigation.
    void transition.ready.catch(() => undefined);
    void transition.finished.then(() => {
      if (current !== transition) return;
      release();
      highlight();
    }, () => { if (current === transition) release(); });
  };
}
