import { tex, type Notation } from "../cases.ts";
import { layout, LayoutGap } from "../layout.ts";
import { draw } from "../ink.ts";
import "./reference-pair.css";

// The comparison engines are loaded only on request. The moving scene
// cannot select a geometry or a binding from either reference.
export function comparison(parent: HTMLElement, endpoints: readonly [Notation, Notation]) {
  const panel = document.createElement("details");
  panel.className = "reference-pair line";
  panel.innerHTML = "<summary>Compare both endpoints with KaTeX and MathJax</summary>";
  parent.append(panel);
  let active = true, loaded = false;
  async function load() {
    const { katexHtml, loadMathJax, mathJaxSvg } = await import("../references.ts");
    if (!active) return;
    const engine = loadMathJax().catch((e: unknown) => new Error(String(e)));
    const grid = document.createElement("div");
    grid.className = "reference-grid";
    for (const label of ["", "Source", "Destination"]) {
      const title = document.createElement("strong");
      title.textContent = label;
      grid.append(title);
    }
    function row(label: string) {
      const header = document.createElement("span");
      header.textContent = label;
      const cells = endpoints.map(() => {
        const cell = document.createElement("div");
        cell.dataset["engine"] = label;
        return cell;
      });
      grid.append(header,...cells);
      return cells;
    }
    const kp = row("KP"), katex = row("KaTeX"), jax = row("MathJax");
    panel.append(grid);
    for (const [i,endpoint] of endpoints.entries()) {
      const k = kp[i]!, reference = katex[i]!;
      try { k.append(draw(layout(endpoint))); }
      catch (error) {
        if (!(error instanceof LayoutGap)) throw error;
        k.textContent = error.message;
        k.className = "note";
      }
      const ka = katexHtml(tex(endpoint), true);
      reference.append(ka instanceof Error ? ka.message : ka);
      jax[i]!.textContent = "…";
    }
    const mj = await engine;
    for (const [i,endpoint] of endpoints.entries()) {
      if (!active) return;
      const item = mj instanceof Error ? mj : await mathJaxSvg(mj, tex(endpoint), true).catch((e: unknown) => new Error(String(e)));
      if (active) jax[i]!.replaceChildren(item instanceof Error ? item.message : item);
    }
  }
  panel.ontoggle = () => {
    if (!panel.open || loaded) return;
    loaded = true;
    load().catch((error: unknown) => { if (active) panel.append("Reference unavailable. " + String(error)); });
  };
  return () => { active = false; panel.ontoggle = null; };
}
