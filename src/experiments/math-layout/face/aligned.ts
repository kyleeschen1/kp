import { tex,type Notation } from "../cases.ts";
import { LayoutGap } from "../layout-values.ts";
import { composeBox,verified,type Placement } from "./box.ts";
import { typeset,type TypeOptions } from "./typeset.ts";

export type Line={id:string;left?:Notation;relation:"="|"≈"|"⇒";right:Notation};
export function aligned(lines:readonly Line[],path="lines",options:Omit<TypeOptions,"path"|"display">={}){
  if(!lines.length)throw new LayoutGap(path,"Give a derivation at least one line.");
  const ids=new Set<string>();
  const rows=lines.map(line=>{
    if(!line.id.trim()||ids.has(line.id))throw new LayoutGap(path,"Name each line once.");
    ids.add(line.id);
    const name=path+"."+line.id;
    const left=typeset(line.left??"",{...options,path:name+".left"});
    const right=typeset(line.right,{...options,path:name+".right"});
    const sign=typeset(line.relation,{path:name+".relation"});
    if(!right.marks.length)throw new LayoutGap(name,"Supply the right side of the line.");
    return {line,left,right,sign};
  });
  const col=Math.max(...rows.map(r=>r.left.width));
  const middle=Math.max(...rows.map(r=>r.sign.width)),gap=5/18;
  const anchor=col+gap+middle/2,rightStart=anchor+middle/2+gap;
  const width=rightStart+Math.max(...rows.map(r=>r.right.width));
  const parts:Placement[]=[];
  // Anchor on the first baseline so a longer continuation never moves
  // earlier rows. Taller neighbors still get their own full clearance.
  let bottom=0;
  const baselines=rows.map(({left,right,sign},i)=>{
    const rise=Math.max(.7,left.rise,right.rise,sign.rise);
    const y=i===0?0:bottom+.5+rise;
    parts.push([left,col-left.width,y],[sign,anchor-sign.width/2,y],[right,rightStart,y]);
    bottom=y+Math.max(.2,left.depth,right.depth,sign.depth);
    return y;
  });
  const box=verified(composeBox(width,parts),path);
  return {box,anchor,baselines,lines};
}

export function linesTex(lines:readonly Line[]){
  const body=lines.map(l=>tex(l.left??"")+"&"+tex(l.relation)+tex(l.right)).join(" \\\\ ");
  return "\\begin{aligned}"+body+"\\end{aligned}";
}
