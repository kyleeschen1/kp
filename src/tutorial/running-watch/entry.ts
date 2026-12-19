import "katex/dist/katex.min.css";
import "./watch.css";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import { mountPassage } from "./reader.ts";
import { cueById, passages, score, type Passage } from "./score.ts";

function bracket(passage: Passage) {
  return `<section class="rw-passage" data-passage="${passage.id}" aria-label="${passage.title}">
    <div class="rw-pin">
      <div class="rw-group"><div class="kp-caption-frame" aria-hidden="true"></div>
        <div class="rw-prompts" aria-live="polite" aria-atomic="true">
          ${passage.cues.map((cue, i) => `<div class="rw-cue" ${i ? 'aria-hidden="true"' : ""}>
            <h3>${cue.question}</h3><p>${cue.copy}</p></div>`).join("")}
        </div>
        <div class="rw-stage" aria-hidden="true"></div>
      </div>
      <p class="rw-next" aria-hidden="true"></p>
    </div>
  </section>`;
}

function documentHtml() {
  return `<article class="rw-article">
    <header class="rw-intro">
      <div class="rw-brand">Kinetic Press <span>Calculus</span></div>
      <h1>${score.title}</h1>
      <p>You’ve picked up speed. Your watch says your average over the last minute is still falling. Can both be right?</p>
    </header>
    ${bracket(passages[0])}
    <div class="rw-prose"><h2>How short a comparison do we need?</h2>
    <p>Ten seconds hid the dip. Five seconds caught it. We want to know what’s happening <em>right now</em>.</p></div>
    ${bracket(passages[1])}
    <footer class="rw-prose"><h2>It was the other edge.</h2>
      <p>Every second brings in a new piece of distance and lets another go. Compare your speed now with your speed one minute ago.</p>
    </footer>
  </article>`;
}

export async function mountRunningWatch(root: HTMLElement) {
  const doc = root.ownerDocument;
  const win = doc.defaultView!;
  const life = new AbortController();
  const { signal } = life;
  const theme = doc.documentElement.dataset["kpTheme"];
  doc.documentElement.dataset["kpTheme"] = "light";
  doc.title = `${score.title} · Kinetic Press`;
  root.dataset["runningWatch"] = "preparing";
  root.innerHTML = documentHtml();
  const views: ReturnType<typeof mountPassage>[] = [];
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let measure = true;
  const fail = (cause: unknown) => {
    life.abort();
    const gap = cause instanceof RunningWatchGap ? cause : new RunningWatchGap("unsupported-motion", String(cause));
    root.dataset["runningWatch"] = gap.status;
    const message = doc.createElement("p");
    message.className = "rw-gap";
    message.textContent = `${gap.code} · ${gap.message}`;
    message.setAttribute("role", "alert");
    root.prepend(message);
    console.error(cause);
  };
  const draw = () => {
    frame = 0;
    if (signal.aborted) return;
    try {
      if (measure) {
        for (const view of views) view.layout(win.innerHeight);
        measure = false;
      }
      const position = win.scrollY;
      for (const view of views) view.render(position, reduced.matches);
    } catch (cause) { fail(cause); }
  };
  const schedule = () => { if (!frame && !signal.aborted) frame = win.requestAnimationFrame(draw); };
  const resize = () => { measure = true; schedule(); };
  try {
    for (const passage of passages) {
      const section = root.querySelector<HTMLElement>(`[data-passage="${passage.id}"]`)!;
      views.push(mountPassage(section, passage));
    }
    // Force the real native poses to request their fonts before measuring.
    root.getBoundingClientRect();
    await doc.fonts.ready;
    draw();
    if (!signal.aborted) {
      const query = new URLSearchParams(win.location.search);
      const key = query.get("cue");
      if (key) {
        const cue = cueById(key);
        const index = passages.findIndex(p => p.cues.some(c => c.id === cue.id));
        win.scrollTo(0, views[index]!.seek(cue.id, Number(query.get("p") ?? 0)));
        draw();
      }
      if (!signal.aborted) root.dataset["runningWatch"] = "ready";
      for (const view of views) view.fonts.subscribe(resize);
      win.addEventListener("scroll", schedule, { passive: true, signal });
      win.addEventListener("resize", resize, { signal });
      reduced.addEventListener("change", schedule, { signal });
    }
  } catch (cause) { fail(cause); }
  return () => {
    life.abort();
    if (frame) win.cancelAnimationFrame(frame);
    for (const view of views) view.dispose();
    if (theme === undefined) delete doc.documentElement.dataset["kpTheme"];
    else doc.documentElement.dataset["kpTheme"] = theme;
  };
}
