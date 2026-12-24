import { renderLatexToHtml } from "../../rendering/katex-adapter.ts";

type MathJax = {
  startup: { promise: Promise<void> };
  tex2svgPromise: (tex: string, options: { display: boolean }) => Promise<HTMLElement>;
};

declare global {
  interface Window { MathJax?: MathJax }
}

export async function loadMathJax(): Promise<MathJax> {
  const { default: mathJaxUrl } = await import("mathjax/tex-svg.js?url").catch((cause:unknown)=>{
    throw new Error("The local MathJax component failed to load.",{cause});
  });
  // Load the local combined component only on this page. The sheet supplies
  // accessible MathML via KaTeX and never asks MathJax to scan the document.
  Object.assign(window, { MathJax: {
    startup: { typeset: false },
    loader: { paths: { fonts: "/node_modules/@mathjax" } },
    options: {
      enableMenu: false, enableEnrichment: false, enableExplorer: false,
      enableSpeech: false, enableBraille: false,
      // The combined component applies menu defaults even with the menu hidden.
      menuOptions: { settings: { enrich: false, speech: false, braille: false, breakInline: false } }
    },
    // Inline comparisons use text style in one unbroken box. Otherwise
    // MathJax can emit a separate SVG at every legal line break.
    svg: { fontCache: "local", linebreaks: { inline: false } }
  } });
  const script = document.createElement("script");
  script.src = mathJaxUrl;
  await new Promise<void>((resolve, reject) => {
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("The local MathJax component failed to load."));
    document.head.append(script);
  });
  const engine = window.MathJax;
  if (!engine?.startup.promise) throw new Error("MathJax did not start.");
  await engine.startup.promise;
  return engine;
}

export function katexHtml(tex: string, display: boolean) {
  const host = document.createElement("div");
  host.innerHTML = renderLatexToHtml(tex, { displayMode: display, output: "htmlAndMathml" });
  const math = host.querySelector<HTMLElement>(".katex");
  if (!math || host.querySelector(".katex-error")) return new Error("KaTeX could not render " + tex);
  // Remove only the outer display block so it does not add page margins.
  return math;
}

export async function mathJaxSvg(engine: MathJax, tex: string, display: boolean) {
  const host = await engine.tex2svgPromise(tex, { display });
  const roots = host.querySelectorAll<SVGSVGElement>("svg:not(svg svg)");
  const svg = roots[0];
  if (!svg || roots.length !== 1 || host.querySelector('[data-mml-node="merror"]'))
    throw new Error("MathJax could not render " + tex);
  // MathJax emits a 1000-unit em. Preserve its entire viewport and baseline,
  // bypassing the host prose font's ex/em ratio when sizing the comparison.
  const { y, width, height } = svg.viewBox.baseVal;
  if (!(width > 0 && height > 0)) throw new Error("MathJax returned an empty viewport.");
  svg.style.width = width / 1000 + "em";
  svg.style.height = height / 1000 + "em";
  svg.style.verticalAlign = -(height + y) / 1000 + "em";
  svg.setAttribute("aria-hidden", "true");
  return svg;
}
