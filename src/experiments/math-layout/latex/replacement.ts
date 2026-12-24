import { children } from "./projection.ts";
import type { Formula } from "./meaning.ts";
import type { Name,Written } from "./written.ts";

// Test the scope at each destination. A variable printed in the endpoint
// of an integral sees its outer scope, even when the same letter is bound
// in the integrand. A name elsewhere in the line cannot cause capture.
export function destinations(outer:Formula,parameter:string,input:Formula){
  const free=new Set(input.symbols.filter(s=>s.role==="free").map(s=>s.written.name));
  const refs=new Map(outer.symbols.map(s=>[s.written,s]));
  const sites:Name[]=[];
  const conflicts:{site:Name;binder:Name}[]=[];
  function visit(w:Written,bindings:readonly Name[]){
    if(w.kind==="name"){
      if(refs.get(w)?.role!=="free"||w.name!==parameter)return;
      sites.push(w);
      for(const binder of bindings)if(free.has(binder.name))conflicts.push({site:w,binder});
      return;
    }
    if(w.kind==="limit"||w.kind==="sum"||w.kind==="integral"&&w.limits){
      const binder=w.kind==="sum"?w.binder:w.variable;
      for(const child of children(w))if(child!==binder&&child!==w.body)visit(child,bindings);
      visit(w.body,[...bindings,binder]);
      return;
    }
    for(const child of children(w))visit(child,bindings);
  }
  visit(outer.written,[]);
  if(conflicts.length)return {kind:"capture",conflicts,sites} as const;
  const coordinate=sites.find(site=>refs.get(site)?.coordinate);
  if(coordinate)return {kind:"coordinate",at:coordinate} as const;
  if(!sites.length)return {kind:"absent",parameter} as const;
  return {kind:"ready",sites,argument:input.written} as const;
}
