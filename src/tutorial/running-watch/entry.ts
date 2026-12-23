import "katex/dist/katex.min.css";
import "./watch.css";
import { renderLatexToHtml } from "../../rendering/katex-adapter.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";
import type { mountPassage } from "./reader.ts";
import type { mountCloser } from "./closer.ts";
import { teacherNotes, textAddress, textPassage, watchAddress } from "./text.ts";
import { readEvidence } from "./evidence.ts";
import { watchReading, watchNavigation, type EssayReading } from "./navigation.ts";
import { passages, score, type Passage } from "./score.ts";

function motionPassage(passage: Passage, essay?: EssayReading) {
  const card = passage.id === "watch" && essay === "essay";
  return `<section class="rw-passage" data-passage="${passage.id}" aria-label="${passage.title}">
    <div class="rw-pin">
      <div class="rw-group">${card ? "" : '<div class="kp-caption-frame" aria-hidden="true"></div>'}
        <div class="rw-prompts" aria-live="polite" aria-atomic="true">
          ${passage.cues.map((cue, i) => `<div class="rw-cue" ${i ? 'aria-hidden="true"' : ""}>
            <h3>${cue.question}</h3><p>${cue.copy}</p></div>`).join("")}
        </div>
        <div class="rw-stage" aria-hidden="true"></div>
        <span class="rw-audible" role="status" aria-atomic="true"></span>
      </div>
      <p class="rw-next" aria-hidden="true"></p>
    </div>
  </section>`;
}

function documentHtml(text: boolean, essay: EssayReading | undefined, story?: typeof import("./essay-copy.ts")) {
  const render = (p: Passage) => text ? textPassage(p, story) : motionPassage(p, essay);
  return `<article class="rw-article">
    <header class="rw-intro">
      <div class="rw-brand">Kinetic Press <span>Calculus</span><a href="${text ? watchAddress : textAddress}${essay ? "&attention=" + essay : ""}">${text ? "Read with motion" : "Read as text"}</a></div>
      <h1>${score.title}</h1>
      <p>You’re a minute into a run. One number on your watch tells you how fast you’re going now. The other remembers just the last minute.</p>
    </header>
    ${render(passages[0])}
    <div class="rw-prose"><h2>How short a comparison do we need?</h2>
    <p>Ten seconds hid the dip. Five seconds caught it. We want to know what’s happening <em>right now</em>.</p></div>
    <div class="rw-prose rw-transition"><h2>Follow just one edge</h2>
      <p>Leave the old second on the left for a moment. Stay with the new distance on the right. How can an area tell us a speed?</p></div>
    ${render(passages[1])}
    <section class="rw-prose rw-theorem">
      <h2>The Fundamental Theorem of Calculus</h2>
      <p>Start with a continuous speed. Accumulate it to find the distance. Ask how fast that distance is changing and you get the original speed back.</p>
      ${renderLatexToHtml("F(x)=\\int_0^x v(s)\\,ds \\quad\\Longrightarrow\\quad F'(x)=v(x)", { output: "htmlAndMathml" })}
      <p>The argument works just behind the marked time too. Going back reverses both the change in distance and the change in time. Their ratio is still an average speed. We never divide by zero.</p>
      <h2>One useful shortcut</h2>
      <p>Suppose you already know a function <i>G</i> whose derivative is <i>v</i>. Then <i>G</i> and <i>F</i> differ by a constant, since the slope of their difference is zero. Subtract the endpoints and that constant disappears.</p>
      ${renderLatexToHtml("\\int_a^b v(s)\\,ds=G(b)-G(a)", { output: "htmlAndMathml" })}
      <p>That gives us the distance between times <i>a</i> and <i>b</i>, with <i>a</i> earlier. For a rate that can change sign, the same calculation gives the net change. Area below the axis counts against area above it.</p>
    </section>
    ${render(passages[2])}
    <footer class="rw-prose"><h2>It was the other edge.</h2>
      <p>Every second brings in a new piece of distance and lets another go. Compare how fast you’re running with how fast you were running at the other edge.</p>
      <p><a href="${watchAddress}&cue=teacher">Open the prediction on its own</a></p>
      ${teacherNotes()}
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
  const query = new URLSearchParams(win.location.search);
  const text = query.get("mode") === "text";
  root.dataset["readingCards"] = text ? "text" : "motion";
  const views: ReturnType<typeof mountPassage>[] = [];
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
  let navigation: ReturnType<typeof watchNavigation> | undefined;
  let closer: ReturnType<typeof mountCloser> | undefined;
  let frame = 0;
  let measure = true;
  const fail = (cause: unknown) => {
    life.abort();
    const gap = cause instanceof RunningWatchGap ? cause : new RunningWatchGap("unsupported-motion", String(cause));
    root.dataset["runningWatch"] = gap.status;
    const message = doc.createElement("p");
    message.className = "rw-gap";
    message.dataset["problem"] = gap.code;
    message.textContent = gap.code === "unsupported-motion"
      ? "One part of the animation could not be drawn reliably." : gap.message;
    message.setAttribute("role", "alert");
    const link = doc.createElement("a");
    link.href = textAddress;
    link.textContent = "Read the text version";
    const restart = doc.createElement("a");
    restart.href = watchAddress;
    restart.textContent = "Start the lesson";
    message.append(" ", restart, " · ", link);
    root.replaceChildren(message);
    if (gap.code === "unsupported-motion" || gap.code === "missing-target") console.error(cause);
  };
  const draw = () => {
    frame = 0;
    if (signal.aborted) return;
    try {
      if (closer?.active()) {
        closer.paint(measure, reduced.matches);
        measure = false;
        return;
      }
      if (measure) {
        const moment = navigation?.current();
        for (const view of views) view.layout(win.innerHeight);
        measure = false;
        if (moment) navigation!.reflow(moment);
      }
      const position = win.scrollY;
      for (const view of views) view.render(position, reduced.matches);
    } catch (cause) { fail(cause); }
  };
  const schedule = () => { if (!frame && !signal.aborted) frame = win.requestAnimationFrame(draw); };
  const resize = () => { measure = true; schedule(); };
  try {
    // Reject stale evidence before loading graph or compositor code, even
    // if a text-mode switch was appended to a versioned evidence link.
    const evidence = readEvidence(query);
    const reading = watchReading(query, evidence ? win.location.hash : undefined);
    // Placement travels with the review URL. All three read the same essay clock.
    const mode = reading === "caption" || reading === "hybrid" ? "essay" : reading;
    const essay = reading === "essay" || reading === "caption" || reading === "hybrid" ? reading : undefined;
    const story = text && essay ? await import("./essay-copy.ts") : undefined;
    root.innerHTML = documentHtml(text, essay, story);
    if (text) {
      root.dataset["runningWatch"] = "text";
      return dispose;
    }
    const { mountPassage } = await import("./reader.ts");
    if (reading === "return" || reading === "theater") await import("./return.css");
    const lighting = reading === "theater" ? (await import("./theater.ts")).mountTheater : undefined;
    const cinema = essay ? (await import("./essay.ts")).essayPlacement(essay)
      : reading === "cinema" ? (await import("./cinema.ts")).mountCinema : undefined;
    for (const passage of passages) {
      const section = root.querySelector<HTMLElement>(`[data-passage="${passage.id}"]`)!;
      views.push(mountPassage(section, passage, passage.id === "watch" ? mode : undefined, lighting, cinema));
    }
    if (essay) closer = (await import("./closer.ts")).mountCloser(views[0]!, essay, signal);
    // Force the real native poses to request their fonts before measuring.
    root.getBoundingClientRect();
    await doc.fonts.ready;
    draw();
    if (!signal.aborted) {
      navigation = watchNavigation(root, views, signal, draw, fail, reading, closer);
      if (!signal.aborted) root.dataset["runningWatch"] = "ready";
      for (const view of views) view.fonts.subscribe(resize);
      win.addEventListener("scroll", schedule, { passive: true, signal });
      win.addEventListener("resize", resize, { signal });
      reduced.addEventListener("change", schedule, { signal });
    }
  } catch (cause) { fail(cause); }
  return dispose;
  function dispose() {
    life.abort();
    if (frame) win.cancelAnimationFrame(frame);
    for (const view of views) view.dispose();
    delete root.dataset["readingCards"];
    if (theme === undefined) delete doc.documentElement.dataset["kpTheme"];
    else doc.documentElement.dataset["kpTheme"] = theme;
  }
}
