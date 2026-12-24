import type { Notation } from "../cases.ts";
import { LayoutGap } from "../layout.ts";
import type { Name, Span, Written } from "./written.ts";

function row(...pieces: Notation[]): Notation {
  return { row: pieces.flatMap(piece =>
    typeof piece !== "string" && "row" in piece ? piece.row : [piece]) };
}

// Flatten only the printed sequence. Parentheses and repeated occurrences
// remain available in the written tree, even after numeric elaboration.
export function project(w: Written): Notation {
  switch (w.kind) {
    case "name": return w.name;
    case "number": return w.literal;
    case "empty": return "";
    case "negate": return row("-", project(w.body));
    case "group": {
      const inner = project(w.body);
      return w.fence === "round" ? row("(", inner, ")") :
        w.fence === "sized" ? { parentheses: inner } : { row: [inner] };
    }
    case "pair":
      if (w.op === "*") throw new LayoutGap("source." + w.start, "Explicit multiplication spacing needs a layout treatment.");
      return row(project(w.left), w.op === "adjacent" ? "" : w.op, project(w.right));
    case "fraction": return { numerator: project(w.numerator), denominator: project(w.denominator) };
    case "script": return { base: project(w.base), ...(w.sub ? { sub: project(w.sub) } : {}),
      ...(w.sup ? { sup: project(w.sup) } : {}) };
    case "root": return { root: project(w.body), ...(w.index ? { index: project(w.index) } : {}) };
    case "sum": return row({ sumFrom: row(w.binder.name, "=", project(w.lower)), to: project(w.upper) }, project(w.body));
    case "matrix": return { matrix: w.rows.map(r => r.map(project)) };
    case "phantom": return { phantom: project(w.body) };
    case "call": throw new LayoutGap("source." + w.start, "Named function typography is outside the lab.");
  }
}

function children(w: Written): Written[] {
  switch (w.kind) {
    case "number": case "name": case "empty": return [];
    case "negate": case "group": case "phantom": return [w.body];
    case "pair": return [w.left, w.right];
    case "call": return [w.argument];
    case "fraction": return [w.numerator, w.denominator];
    case "root": return w.index ? [w.index, w.body] : [w.body];
    case "script": return [w.base, ...w.sub ? [w.sub] : [], ...w.sup ? [w.sup] : []];
    case "matrix": return w.rows.flat();
    case "sum": return [w.binder, w.lower, w.upper, w.body];
  }
}

export type Occurrence = {
  written: Name; binder?: Name; role: "binding" | "bound" | "free";
};

export function occurrences(root: Written): Occurrence[] {
  const names: Occurrence[] = [];
  function visit(w: Written, scope: ReadonlyMap<string,Name>) {
    if (w.kind === "name") {
      const binder = scope.get(w.name);
      names.push(binder ? { written: w, binder, role: "bound" } : { written: w, role: "free" });
    } else if (w.kind === "sum") {
      // The limits see the outer environment. Only the summand is in scope.
      names.push({ written: w.binder, role: "binding" });
      visit(w.lower, scope);
      visit(w.upper, scope);
      visit(w.body, new Map(scope).set(w.binder.name, w.binder));
    } else children(w).forEach(child => visit(child, scope));
  }
  visit(root, new Map());
  return names.sort((a,b) => a.written.start - b.written.start);
}

export function sourceText(source: string, span: Span) {
  return source.slice(span.start, span.end);
}
