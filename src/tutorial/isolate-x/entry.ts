import "katex/dist/katex.min.css";
import "../reading-cards/reader.css";
import { renderLatexToHtml } from "../../rendering/katex-adapter.ts";
import { logScopes, meanings } from "./pointing.ts";
import { readingHeader } from "../reading-cards/stack.ts";
import { AlgebraGap, lesson, balance, sections, latex, type Cue } from "./score.ts";

const address = "?view=ftc-tutorial&lesson=isolate-x";
const textAddress = address + "&mode=text";

function textReading() {
  const paragraph = (cue: Cue) => `<p>${cue.copy}</p>${renderLatexToHtml(latex(cue.line),
    { displayMode: true, output: "htmlAndMathml", throwOnError: true })}`;
  return lesson.map(cue => `<section class="rw-prose" id="${cue.id}">
    ${cue.section ? `<h2>${sections[cue.section].title}</h2>` : ""}
    ${cue.section === "compare" ? renderLatexToHtml(latex(sections.compare.reference),
      { displayMode: true, output: "htmlAndMathml", throwOnError: true }) : ""}
    ${paragraph(cue)}
    ${cue.id === "log" ? Object.values(meanings).map(({ symbol, title, copy }) =>
      `<details class="rw-area-note"><summary>What does ${symbol} mean here?</summary>
      <p><strong>${title}.</strong> ${copy}</p></details>`).join("") : ""}
    ${cue.id === "log" ? logScopes.slice(1).map(({ tex, title, detail }) =>
      `<details class="rw-area-note"><summary>What does ${renderLatexToHtml(tex, { output: "htmlAndMathml", throwOnError: true })} mean here?</summary>
      <p><strong>${title}.</strong> ${detail}</p></details>`).join("") : ""}
    ${cue.claim ? `<details class="rw-area-note"><summary>Why both sides?</summary>
      ${balance.map(paragraph).join("")}</details>` : ""}</section>`).join("");
}

export async function mountIsolateX(root: HTMLElement) {
  const doc = root.ownerDocument;
  const win = doc.defaultView!;
  const theme = doc.documentElement.dataset["kpTheme"];
  const life = new AbortController();
  const text = new URLSearchParams(win.location.search).get("mode") === "text";
  doc.documentElement.dataset["kpTheme"] = "light";
  doc.title = "Isolate x · Kinetic Press";
  root.dataset["readingCards"] = text ? "text" : "motion";
  root.dataset["isolateX"] = "preparing";
  function fail(cause: unknown) {
    life.abort();
    const gap = cause instanceof AlgebraGap ? cause : new AlgebraGap("unsupported-motion", String(cause));
    root.dataset["isolateX"] = gap.status;
    const warning = doc.createElement("p");
    warning.className = "rw-gap";
    warning.dataset["problem"] = gap.code;
    warning.setAttribute("role", "alert");
    warning.textContent = gap.code === "invalid-position" ? gap.message : "This equation could not be drawn reliably.";
    const retry = doc.createElement("a");
    retry.href = text ? address : textAddress;
    retry.textContent = text ? "Read with motion" : "Read the text version";
    warning.append(" ", retry);
    root.replaceChildren(warning);
    console.error(gap.message);
  }
  try {
    const intro = readingHeader("Algebra", "Isolate x",
      `Scroll to solve both equations, or <a href="${text ? "#power" : address + "&cue=power"}">start with the exponent</a>.`,
      text ? address : textAddress, text);
    root.innerHTML = `<article class="rw-article" ${text ? "" : "data-single-passage"}>${intro}
      ${text ? textReading() : '<section class="rw-passage" aria-label="Isolate x"><div class="rw-pin"></div></section>'}</article>`;
    if (!text) {
      const { mountPassage } = await import("./passage.ts");
      await mountPassage(root, address, life.signal, fail);
    }
    if (!life.signal.aborted) root.dataset["isolateX"] = text ? "text" : "ready";
  } catch (cause) { fail(cause); }
  return () => {
    life.abort();
    delete root.dataset["readingCards"];
    delete root.dataset["isolateX"];
    if (theme === undefined) delete doc.documentElement.dataset["kpTheme"];
    else doc.documentElement.dataset["kpTheme"] = theme;
  };
}
