import { createKpSelectorAnnotatedLatex, type KpSelectorAnnotatedLatexSegment } from "../../rendering/selector-annotated-latex.ts";
import { renderSelectorAnnotatedLatexToHtml } from "../../rendering/katex-adapter.ts";

export type Part = string | readonly [name: string, tex: string];
export type Expression = readonly Part[];
export type Formula = readonly { at?: string; parts: Expression }[];
export function line(...parts: Part[]): Formula { return [{ parts }]; }

/** Trusted data attributes come only from KP's checked selector serializer.
 * KaTeX itself produces structural ink such as the fraction rule and ∫. */
export function renderCardFormula(root: HTMLElement, formula: Formula, namespace: string,
  Gap: new (code: "invalid-score" | "missing-target" | "unsupported-motion", message: string) => Error,
  bars: readonly string[] = ["bar"]) {
  const ids = new Set<string>();
  for (const { at, parts } of formula) {
    const segments: KpSelectorAnnotatedLatexSegment[] = parts.map(part => {
      if (typeof part === "string") return { kind: "latex", latex: part };
      if (ids.has(part[0])) throw new Gap("invalid-score", `Repeated symbol ${part[0]}.`);
      ids.add(part[0]);
      return { kind: "selector", selectorId: part[0], latex: part[1] };
    });
    const annotated = createKpSelectorAnnotatedLatex({
      id: namespace, expectedSelectorIds: segments.flatMap(s => s.kind === "selector" ? [s.selectorId] : []), segments
    });
    const row = root.ownerDocument.createElement("span");
    row.className = "rw-expression";
    if (at) row.dataset["origin"] = at;
    row.innerHTML = renderSelectorAnnotatedLatexToHtml(annotated);
    root.append(row);
    if (row.querySelector(".katex-error")) throw new Gap("invalid-score", `Bad notation ${annotated.rawLatex}.`);
    for (const { selectorId, motionId } of annotated.annotations) {
      const mark = row.querySelector<HTMLElement>(`[data-kp-motion-id="${motionId}"]`);
      if (!mark) throw new Gap("missing-target", `No mark for ${motionId}.`);
      own(mark, selectorId);
    }
    const rules = row.querySelectorAll<HTMLElement>(".frac-line");
    // A balanced division must supply distinct owners for its two rules.
    if (rules.length && rules.length !== bars.length)
      throw new Gap("unsupported-motion", "Missing semantic owners for the fraction rules.");
    rules.forEach((rule, i) => own(rule, bars[i]!));
    for (const sign of row.querySelectorAll<HTMLElement>(".op-symbol")) own(sign, "integral");
  }
}

function own(mark: HTMLElement, id: string) {
  mark.dataset["kpSemanticEntityId"] = id;
  mark.dataset["kpPresentationGroupId"] = `group.${id}`;
}
