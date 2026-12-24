import { LayoutGap } from "../layout-values.ts";
import type { Depth,Measured } from "./math-face.ts";

type Slot={
  id:string;occurrence:string;roles:readonly string[];
  x:number;y:number;size:number;level:Depth;assembly?:string;
};
export type Piece=Slot & (
  | {kind:"glyph";glyph:Measured;symbol:string}
  | {kind:"rule";width:number;height:number;symbol:"fraction bar"|"radical roof"}
);
export type Box={width:number;rise:number;depth:number;italic:number;marks:Piece[]};
export type Placement=readonly [box:Box,x:number,y:number];
export type Bounds={left:number;right:number;top:number;bottom:number};

export function space(width=0):Box{
  return {width,rise:0,depth:0,italic:0,marks:[]};
}
function origin(id:string,level:Depth):Slot{
  return {id,occurrence:id,roles:[],x:0,y:0,size:1,level};
}
export function glyphBox(id:string,symbol:string,glyph:Measured,level:Depth):Box{
  const {width,rise,depth,italic}=glyph;
  return {width,rise,depth,italic,marks:[{...origin(id,level),kind:"glyph",glyph,symbol}]};
}
export function bar(id:string,symbol:"fraction bar"|"radical roof",width:number,height:number,level:Depth):Box{
  return {width,rise:height/2,depth:height/2,italic:0,
    marks:[{...origin(id,level),kind:"rule",symbol,width,height}]};
}
export function composeBox(width:number,parts:readonly Placement[],italic=0):Box{
  const out=space(width);
  out.italic=italic;
  for(const [box,x,y] of parts){
    out.rise=Math.max(out.rise,box.rise-y);
    out.depth=Math.max(out.depth,box.depth+y);
    for(const m of box.marks)out.marks.push({...m,x:m.x+x,y:m.y+y});
  }
  return out;
}
export function scaleBox(box:Box,k:number):Box{
  if(k===1)return box;
  const {width,rise,depth,italic}=box;
  return {width:width*k,rise:rise*k,depth:depth*k,italic:italic*k,
    marks:box.marks.map(m=>({...m,x:m.x*k,y:m.y*k,size:m.size*k}))};
}

export function annotate(box:Box,role:string,path:string,exact=false,instance=role):Box{
  if([role,instance].some(label=>!label.trim()||label.includes("::")))throw new LayoutGap(path,"Name this role without ::.");
  return {...box,marks:box.marks.map(m=>{
    // A mark may belong to several teaching objects. Its innermost
    // explicit occurrence survives an outer grouping or reparenting.
    const occurrence=m.roles.length?m.occurrence:exact?instance:instance+"::"+m.id.slice(path.length);
    return {...m,occurrence,roles:[...m.roles,role]};
  })};
}
export function ink(m:Piece):Bounds{
  const {size:s,x,y}=m;
  if(m.kind==="rule")
    return {left:x,right:x+m.width*s,top:y-m.height*s/2,bottom:y+m.height*s/2};
  const g=m.glyph;
  return {left:x+s*g.left,right:x+s*g.right,top:y-s*g.rise,bottom:y+s*g.depth};
}
export function extent(marks:readonly Piece[]):Bounds{
  if(!marks.length)return {left:0,right:0,top:0,bottom:0};
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const m of marks){
    const b=ink(m);
    left=Math.min(left,b.left);right=Math.max(right,b.right);
    top=Math.min(top,b.top);bottom=Math.max(bottom,b.bottom);
  }
  return {left,right,top,bottom};
}
export function verified(box:Box,path:string){
  const names=new Set<string>(),slots=new Set<string>();
  if(![box.width,box.rise,box.depth,box.italic].every(Number.isFinite)||box.width<0)
    throw new LayoutGap(path,"A settled box needs finite dimensions.");
  for(const m of box.marks){
    if(names.has(m.occurrence)||slots.has(m.id))throw new LayoutGap(m.id,"Use a distinct identity for each occurrence.");
    names.add(m.occurrence);slots.add(m.id);
    const b=ink(m);
    if(m.size<=0||![m.x,m.y,m.size,...Object.values(b)].every(Number.isFinite)||b.left>b.right||b.top>b.bottom||
      b.top< -box.rise-1e-8||b.bottom>box.depth+1e-8)
      throw new LayoutGap(m.id,"The measured ink must fit its vertical extent.");
  }
  return box;
}
