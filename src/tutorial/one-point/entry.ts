import "katex/dist/katex.min.css";
import "../reading-cards/reader.css";
import { renderLatexToHtml } from "../../rendering/katex-adapter.ts";
import { readingHeader } from "../reading-cards/stack.ts";
import { comparison, GrowthGap, money, percent, starts } from "./model.ts";
import { acts, address, explanation, link, settingsFrom, story, type Settings } from "./score.ts";
import { tex } from "./formulas.ts";

function textReading(options: Settings) {
  const sequence = story(options.start, options.route);
  return sequence.map((beat, i) => {
    const equation = tex(beat);
    return `<section class="rw-prose" id="${beat.id}">
    ${beat.act !== sequence[i - 1]?.act ? "<h2>" + acts[beat.act] + "</h2>" : ""}
    <p>${beat.copy}</p>
    ${equation ? renderLatexToHtml(equation, { displayMode: true, output: "htmlAndMathml", throwOnError: true }) : ""}
    ${beat.id === "log" ? '<a href="?view=ftc-tutorial&lesson=isolate-x&mode=text#log">See the same step with 2 and 16</a>' : ""}
    <p>${explanation(beat, options)}</p></section>`;
  }).join("");
}

function result({ start, years, route }: Settings) {
  const { last } = comparison(start, years);
  const equation = route === "graphs" ? "" : renderLatexToHtml(
    "\\left(\\frac{1.03}{1.02}\\right)^{" + years + "} " + (years ? "\\approx " : "=") + last.ratio.toFixed(4),
    { displayMode: true, output: "htmlAndMathml", throwOnError: true });
  const why = years === 0 ? "Both countries grow at the same rate from the start. The incomes stay equal."
    : years === 72 ? "The faster country gets all 72 years at 3%. Its percentage lead grows every year."
    : "The ratio grows for " + years + (years === 1 ? " year." : " years.") + " Once both countries grow at 2%, the annual factors cancel out.";
  return `<p>${why}</p>
    ${equation}
    <p>In year 72 the lead is ${percent(last.lead)}, a difference of ${money(last.gap)} per person.</p>`;
}

function afterword(options: Settings, text: boolean) {
  const href = (next: Settings) => link(next) + (text ? "&mode=text" : "");
  const full = options.route === "full";
  return `<h2>Which years count?</h2>
    <section data-comparison>${result(options)}</section>
    <details class="rw-area-note"><summary>Would twenty years double the lead?</summary>
      <p>A little more. The first decade puts one country ${percent(comparison(options.start, 10).last.lead)} ahead. The next decade multiplies that larger ratio by the same factor again. That puts it ${percent(comparison(options.start, 20).last.lead)} ahead.</p>
    </details>
    <h2>Does the starting income matter?</h2>
    <p>Would it take fewer years to double the other country’s income? Try the same comparison starting at
    ${starts.filter(n => n !== options.start).map(start =>
      '<a href="' + href({ ...options, start }) + '">' + money(start) + '</a>').join(" or ")} per person.</p>
    <details class="rw-area-note"><summary>Check your prediction</summary>
      <p>Doubling both starting incomes doubles every dollar gap. It leaves every ratio alone. The first annual reading above double is still year 72 if the growth advantage lasts that long.</p>
    </details>
    <p><a href="${href({ ...options, route: full ? "graphs" : "full" })}">${full ? "Read again with just the graphs" : "See how the logarithm finds the year"}</a></p>
    <details class="rw-area-note"><summary>About this demonstration</summary>
      <p>These are hypothetical economies. Income means average annual income per person in dollars of constant purchasing power. The rates compound annually. The curves use fractional powers between observations. Dollar amounts and gaps are rounded independently to the nearest dollar. These assumptions illustrate one effect in isolation and give no forecast for any country.</p>
      <p>We used AI to help write and build this lesson. The short reading uses the same graphs and skips six steps of algebra. The example with 2 and 16 comes from <a href="?view=ftc-tutorial&lesson=isolate-x&cue=log">Isolate x</a>. Your browser computes each comparison locally, without a live AI call.</p>
    </details>`;
}

export async function mountGrowth(root: HTMLElement) {
  const doc = root.ownerDocument, win = doc.defaultView!;
  const theme = doc.documentElement.dataset["kpTheme"];
  const life = new AbortController();
  const query = new URLSearchParams(win.location.search);
  const text = query.get("mode") === "text";
  doc.documentElement.dataset["kpTheme"] = "light";
  doc.title = "One percentage point · Kinetic Press";
  root.dataset["readingCards"] = text ? "text" : "motion";
  root.dataset["onePoint"] = "preparing";
  function fail(cause: unknown) {
    life.abort();
    const gap = cause instanceof GrowthGap ? cause : new GrowthGap("unsupported-motion", String(cause));
    root.dataset["onePoint"] = gap.status;
    const warning = doc.createElement("p");
    warning.className = "rw-gap";
    warning.dataset["problem"] = gap.code;
    warning.setAttribute("role", "alert");
    warning.textContent = gap.code === "invalid-position" ? gap.message : "This comparison could not be drawn reliably.";
    const retry = doc.createElement("a");
    retry.href = text ? address : address + "&mode=text";
    retry.textContent = text ? "Read with motion" : "Read the text version";
    warning.append(" ", retry);
    root.replaceChildren(warning);
    console.error(gap.message);
  }
  try {
    const options = settingsFrom(query);
    const intro = readingHeader("Economics", "One percentage point",
      "Could one extra percentage point of growth each year make a country twice as rich in a lifetime?" + (text ? "" : " Scroll to compare."),
      link(options) + (text ? "" : "&mode=text"), text);
    root.innerHTML = `<article class="rw-article" ${text ? "" : "data-single-passage"}>${intro}
      ${text ? textReading(options) : '<section class="rw-passage" aria-label="Comparing incomes"><div class="rw-pin"></div></section>'}
      <footer class="rw-prose">${afterword(options, text)}</footer></article>`;
    if (!text) {
      const { readGrowth } = await import("./reader.ts");
      const answer = root.querySelector("[data-comparison]")!;
      let years = options.years;
      await readGrowth(root, options, life.signal, () => {
        if (years === options.years) return;
        years = options.years;
        answer.innerHTML = result(options);
      }, fail);
    }
    if (!life.signal.aborted) root.dataset["onePoint"] = text ? "text" : "ready";
  } catch (cause) { fail(cause); }
  return () => {
    life.abort();
    delete root.dataset["readingCards"];
    delete root.dataset["onePoint"];
    if (theme === undefined) delete doc.documentElement.dataset["kpTheme"];
    else doc.documentElement.dataset["kpTheme"] = theme;
  };
}
