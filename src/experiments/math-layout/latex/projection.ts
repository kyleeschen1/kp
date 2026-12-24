import type { Notation } from "../cases.ts";
import { LayoutGap } from "../layout-values.ts";
import type { Calculus } from "./calculus.ts";
import type { Name, Span, Written } from "./written.ts";

function row(...pieces: Notation[]): Notation {
  return { row: pieces.flatMap(piece =>
    typeof piece !== "string" && "row" in piece ? piece.row : [piece]) };
}

// Flatten only the printed sequence. Parentheses and repeated occurrences
// remain available in the written tree, even after numeric elaboration.
export function project(w:Written):Notation{return present(w,false,false);}
export function projectMath(w:Written,annotate=true):Notation{return present(w,true,annotate);}
export const addressOf=(span:Span)=>"source."+span.start+"."+span.end;

function present(w:Written,independent:boolean,annotate:boolean):Notation{
  const project=(node:Written)=>present(node,independent,annotate);
  const printed=(span:Span,notation:Notation):Notation=>annotate?{part:addressOf(span),notation}:notation;
  const spaces=(join:number):Notation[]=>w.spaces?.filter(s=>s.join===join).map(s=>printed(s,{space:"thin"}))??[];
  const marker=(s:Span & {glyph:"d"|"∂"|"upright"})=>printed(s,s.glyph==="upright"?{upright:"d"}:s.glyph);
  switch (w.kind) {
    case "name": return printed(w,w.name);
    case "macro":{
      const numerator=row(project(w.factor),{base:project(w.squared),sup:"2"});
      return printed(w.command,{numerator,denominator:"2"});
    }
    case "number": return printed(w,w.literal);
    case "symbol":return printed(w,w.name==="upright"?{upright:"d"}:w.name);
    case "empty": return "";
    case "negate": return row("-",...spaces(w.body.start),project(w.body));
    case "group": {
      const inner = project(w.body);
      return w.fence === "round" ? row("(", inner, ")") :
        w.fence === "sized" ? { parentheses: inner } : { row: [inner] };
    }
    case "pair":
      if (w.op === "*" && !independent) throw new LayoutGap("source." + w.start, "Explicit multiplication spacing needs a layout treatment.");
      return row(project(w.left),...spaces(w.left.end),w.op === "adjacent" ? "" : w.op==="*"?"⋅":w.op,
        ...spaces(w.right.start),project(w.right));
    case "fraction": return { numerator: project(w.numerator), denominator: project(w.denominator) };
    case "script": return { base: project(w.base), ...(w.sub ? { sub: project(w.sub) } : {}),
      ...(w.sup ? { sup: project(w.sup) } : {}) };
    case "root": return { root: project(w.body), ...(w.index ? { index: project(w.index) } : {}) };
    case "sum": return row({sumFrom:row(project(w.binder),...spaces(w.binder.end),"=", ...spaces(w.lower.start),
      project(w.lower)),to:project(w.upper)},...spaces(w.body.start),project(w.body));
    case "matrix": return { matrix: w.rows.map(r => r.map(project)) };
    case "phantom": return { phantom: project(w.body) };
    case "call":
      if(!independent)throw new LayoutGap("source."+w.start,"Use KP Equation for named functions.");
      return row({fn:w.name},...spaces(w.argument.start),project(w.argument));
    case "integral":{
      const sign:Notation={operator:"int",...(w.limits?{lower:project(w.limits.lower),upper:project(w.limits.upper)}:{})};
      const gap=spaces(w.differential.start);
      // An authored space replaces the conventional one before dx.
      if(!gap.length)gap.push({space:"thin"});
      return row(printed(w.operator,sign),...w.implicitOne?[""]:[...spaces(w.body.start),project(w.body)],
        ...gap,marker(w.differential),...spaces(w.variable.start),project(w.variable));
    }
    case "limit":{
      const target=project(w.target);
      const approach:Notation=w.side==="both"?target:{base:target,sup:printed(w.sideSpan!,w.side==="left"?"-":"+")};
      const lower=row(project(w.variable),...spaces(w.arrow.start),printed(w.arrow,"→"),...spaces(w.target.start),approach);
      return row(printed(w.operator,{namedOperator:"lim",lower}),...spaces(w.body.start),project(w.body));
    }
    case "derivative":{
      const withPower=(base:Notation,degree:number,span:Span|undefined):Notation=>
        span?{base,sup:printed(span,String(degree))}:base;
      const top=withPower(marker(w.marker),w.order,w.orderSpan);
      const bottom=row(...w.directions.flatMap(d=>[...spaces(d.marker.start),marker(d.marker),...spaces(d.variable.start),
        withPower(project(d.variable),d.degree,d.power)]));
      const body=row(...spaces(w.body.start),project(w.body));
      const fraction:Notation={numerator:w.form==="operator"?top:row(top,body),denominator:bottom};
      return w.form==="operator"?row(fraction,body):fraction;
    }
  }
}

export function children(w: Written): Written[] {
  switch (w.kind) {
    case "macro":return [w.factor,w.squared];
    case "number": case "symbol": case "name": case "empty": return [];
    case "integral": return [...w.limits?[w.limits.lower,w.limits.upper]:[], w.body,w.variable];
    case "limit": return [w.variable,w.target,w.body];
    case "derivative": return [w.body,...w.directions.map(d=>d.variable)];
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

export function operations(w:Written):Calculus[]{
  const here:Calculus[]=w.kind==="integral"||w.kind==="limit"||w.kind==="derivative"?[w]:[];
  return here.concat(children(w).flatMap(operations));
}

export type Occurrence = {
  coordinate?:"integration"|"differentiation";
  written: Name; binder?: Name; role: "binding" | "bound" | "free";
};

export function occurrences(root: Written): Occurrence[] {
  const names: Occurrence[] = [];
  function visit(w: Written, scope: ReadonlyMap<string,Name>, coordinate?: "integration"|"differentiation") {
    if (w.kind === "name") {
      const binder = scope.get(w.name);
      const tag=coordinate?{coordinate}:{};
      names.push(binder ? { written: w, binder, role: "bound",...tag } : { written: w, role: "free",...tag });
    } else if(w.kind==="limit"||w.kind==="integral"){
      if(w.kind==="integral"&&!w.limits){
        // An antiderivative may still depend on its integration variable.
        visit(w.variable,scope,"integration");visit(w.body,scope);
        return;
      }
      names.push({written:w.variable,role:"binding"});
      if(w.kind==="limit")visit(w.target,scope);
      else if(w.limits){visit(w.limits.lower,scope);visit(w.limits.upper,scope);}
      visit(w.body,new Map(scope).set(w.variable.name,w.variable));
    } else if(w.kind==="derivative"){
      for(const d of w.directions)visit(d.variable,scope,"differentiation");
      visit(w.body,scope);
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
