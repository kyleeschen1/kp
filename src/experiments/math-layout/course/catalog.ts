import { LayoutGap } from "../layout-values.ts";
import type { Notation } from "../cases.ts";

export type Role = {id:string;name:string;meaning:string;component?:string};
export type Form = readonly [title:string,notation:Notation];
export type Entry = {
  id:string; revision:string; area:string; title:string; definition:string;
  assumption:string; limit:string; roles:readonly Role[]; forms:readonly [Form,Form];
  requires:readonly (readonly [id:string,reason:string])[];
  readings:readonly (readonly [label:string,href:string])[];
};
export type Edge = {from:string;to:string;reason:string}&(
  {kind:"component";role:string}|{kind:"requires"}
);

export const part=(part:string,notation:Notation,instance?:string):Notation=>({part,notation,...instance?{instance}:{}});
export const row=(...row:Notation[]):Notation=>({row});
export const frac=(numerator:Notation,denominator:Notation):Notation=>({numerator,denominator});
export const exp=(base:Notation,sup:Notation="2"):Notation=>({base,sup});
export const sub=(base:Notation,sub:Notation):Notation=>({base,sub});
export const role=(id:string,name:string,meaning:string,component?:string):Role=>
  ({id,name,meaning,...component?{component}:{}});
export function shelfUrl(id:string,role?:string){
  return "?"+new URLSearchParams({view:"shelf",id,...role?{role}:{}});
}

// Every reverse link is computed from its originating role or prerequisite.
// Two uses of one object may have different pedagogical reasons.
export function catalog(records:readonly Entry[]){
  const byId=new Map<string,Entry>();
  const edges:Edge[]=[];
  for(const r of records){
    if(!r.id||byId.has(r.id)||!r.revision)throw new LayoutGap(r.id,"Supply a unique object and revision.");
    byId.set(r.id,r);
    const ids=new Set<string>();
    if(!r.roles.length)throw new LayoutGap(r.id,"Name at least one role.");
    for(const p of r.roles){
      if(!p.id||ids.has(p.id))throw new LayoutGap(r.id,"Supply distinct roles.");
      ids.add(p.id);
      if(p.component)edges.push({kind:"component",from:r.id,to:p.component,reason:p.meaning,role:p.id});
    }
    for(const [to,reason] of r.requires)edges.push({kind:"requires",from:r.id,to,reason});
    for(const [,href] of r.readings)if(!/^(night\.html)?\?view=[a-z-]+(&|$)/.test(href))
      throw new LayoutGap(r.id,"Use a local lesson reading.");
  }
  function get(id:string){
    const record=byId.get(id);
    if(!record)throw new LayoutGap(id,"This object has no definition here.");
    return record;
  }
  const forward=(id:string)=>edges.filter(e=>e.from===id);
  const uses=(id:string)=>edges.filter(e=>e.to===id);
  function dependencies(id:string){
    const stack=new Set<string>(),visited=new Set<string>();
    function visit(key:string){
      get(key);
      if(stack.has(key))throw new LayoutGap(key,"Break the dependency cycle.");
      if(visited.has(key))return;
      stack.add(key);
      for(const e of forward(key))visit(e.to);
      stack.delete(key);
      visited.add(key);
    }
    visit(id);
    visited.delete(id);
    return [...visited].map(get);
  }
  for(const id of byId.keys())dependencies(id);
  function packet(id:string){
    return {entry:get(id),outgoing:forward(id),incoming:uses(id),dependencies:dependencies(id).map(e=>[e.id,e.revision])};
  }
  function find(query:string){
    const words=query.trim().toLowerCase().split(/\s+/);
    return records.filter(r=>{
      const text=[r.id,r.title,r.area,r.definition,...r.roles.map(p=>p.name)].join(" ").toLowerCase();
      return words.every(w=>text.includes(w));
    });
  }
  return {get,forward,uses,dependencies,packet,find};
}
