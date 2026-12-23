import { cardLift } from "./card-lift.ts";

export function centerPaper(pin: HTMLElement, paper: HTMLElement, viewport: number) {
  // Include the exposed parent question in the available space on short screens.
  const top = Math.max(8, Math.round((viewport - paper.offsetHeight) / 2 - paper.offsetTop));
  pin.style.top = `${top}px`;
  return top;
}

export function inlineClaim(paragraph: HTMLElement, before: string, words: string, after: string) {
  const link = paragraph.ownerDocument.createElement("a");
  link.className = "rw-claim";
  link.textContent = words;
  paragraph.replaceChildren(before, link, after);
  return link;
}

function returnButton(doc: Document) {
  const button = doc.createElement("button");
  button.type = "button";
  button.setAttribute("data-study-return", "");
  return button;
}

export function cardReturns(group: HTMLElement, prose: HTMLElement, target: string) {
  const close = returnButton(group.ownerDocument);
  close.className = "rw-card-close";
  close.textContent = "×";
  close.setAttribute("aria-label", "Close and return to " + target);
  group.prepend(close);
  const resume = returnButton(group.ownerDocument);
  resume.className = "rw-resume";
  resume.textContent = "↖ Return to " + target;
  resume.hidden = true;
  prose.after(resume);
  return resume;
}

// The sheet path belongs to the visit. Lessons own the reading address and
// seek their own clock inside lift(), before the new positions are sampled.
export function retainedCards(pin: HTMLElement, main: HTMLElement, signal: AbortSignal) {
  const win = pin.ownerDocument.defaultView!;
  const back = returnButton(pin.ownerDocument);
  back.setAttribute("data-parent-card", "");
  back.hidden = true;
  main.before(back);
  main.dataset["depth"] = "0";
  pin.setAttribute("data-reading-stack", "");
  const lift = cardLift(pin, signal);
  function show(path: readonly [HTMLElement] | readonly [HTMLElement, HTMLElement] | readonly [],
    label = "", question = "") {
    const current = path.at(-1);
    if (current) pin.dataset["card"] = current.dataset["sheet"]!;
    else delete pin.dataset["card"];
    main.inert = !!current;
    for (const card of pin.querySelectorAll<HTMLElement>(":scope > [data-sheet]")) {
      if (card === main) continue;
      const depth = path.findIndex(el => el === card) + 1;
      if (depth) card.dataset["depth"] = String(depth);
      card.hidden = !depth;
      card.inert = card !== current;
    }
    back.hidden = !current;
    if (current) {
      back.textContent = "← " + question;
      back.setAttribute("aria-label", label + ". " + question);
    }
  }
  win.addEventListener("keydown", event => {
    if (event.key !== "Escape" || back.hidden) return;
    event.preventDefault();
    if (!event.repeat) win.history.back();
  }, { signal });
  pin.addEventListener("click", event => {
    if (!back.hidden && event.target instanceof Element && event.target.closest("[data-study-return]")) {
      event.preventDefault();
      win.history.back();
    }
  }, { signal });
  return { back, show, lift };
}

// History moves immediately. Only the retained paper animates. A new tab
// opened from a claim must have the same one-Back path as an in-page click.
export function enterReading(history: History, parent: { url: string; state: object },
  child: { url: string; state: object }) {
  history.replaceState(parent.state, "", parent.url);
  history.pushState(child.state, "", child.url);
}

/** Static lesson copy only. Reading URLs come from the lesson, never the query string. */
export function readingHeader(subject: string, title: string, description: string, alternate: string, text: boolean) {
  return `<header class="rw-intro">
    <div class="rw-brand">Kinetic Press <span>${subject}</span><a href="${alternate}">${text ? "Read with motion" : "Read as text"}</a></div>
    <h1>${title}</h1>
    <p>${description}</p>
  </header>`;
}
