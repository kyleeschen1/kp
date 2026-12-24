import {LayoutGap} from "../layout-values.ts";
import {face} from "./math-face.ts";
import {commands} from "./outline-commands.ts";
import {placed} from "./joined-ink.ts";
import type {Piece} from "./box.ts";

type Knot={x:number;y:number;curve?:string};
const xy=({x,y}:Knot)=>x+" "+y;
function rings(m:Piece){
  const x=m.x*face.units,y=-m.y*face.units;
  if(m.kind==="rule"){
    const right=x+m.width*m.size*face.units,half=m.height*m.size*face.units/2;
    return [[{x,y:y-half},{x:right,y:y-half},{x:right,y:y+half},{x,y:y+half}]];
  }
  const result:Knot[][]=[];
  let group:Knot[]=[];
  for(const {op,points} of commands(m.glyph.id)){
    const last=group.at(-1);
    if(op==="Z"){
      const first=group[0]!;
      if(!last)throw new LayoutGap(m.id,"Close a populated connector.");
      if(first.x===last.x&&first.y===last.y)group[0]=group.pop()!;
      result.push(group);group=[];
      continue;
    }
    const p=points.map((n,i)=>n*m.size+(op==="V"||i%2?y:x));
    if(op==="V")group.push({x:last!.x,y:p[0]!});
    else if(op==="H")group.push({x:p[0]!,y:last!.y});
    else group.push({x:p.at(-2)!,y:p.at(-1)!,...op==="C"?{curve:p.slice(0,4).join(" ")}:{}});
  }
  if(group.length||!result.length)throw new LayoutGap(m.id,"Use closed caps for an assembled stroke.");
  return result;
}

// Filling overlapping contours together hides a seam, but a heavier
// stroke would also follow each internal edge. Cut both connectors at
// their flat ends. Bridge only corresponding straight sides. Every
// control point on a curved terminal stays in its original position.
function sew(id:string,a:Knot[],b:Knot[],axis:"x"|"y"){
  const cross=axis==="y"?"x":"y";
  function cut(path:Knot[],high:boolean){
    const extreme=(high?Math.max:Math.min)(...path.map(p=>p[axis]));
    const i=path.findIndex((p,j)=>p[axis]===extreme&&!p.curve&&path.at(j-1)![axis]===extreme);
    if(i<0)throw new LayoutGap(id,"Expected a straight connector edge.");
    return path.slice(i).concat(path.slice(0,i));
  }
  const lower=cut(a,true),upper=cut(b,false);
  if(lower[0]![axis]<=upper[0]![axis])throw new LayoutGap(id,"Expected overlapping terminals.");
  function bridge(left:Knot[],right:Knot[]){
    const p=left.at(-1)!,q=right[0]!;
    // The parallel-bar design tapers by one unit across a full extender.
    if(p.curve||right[1]!.curve||Math.abs(p[cross]-q[cross])>1.0001||
        Math.abs(p[cross]-left.at(-2)![cross])>1.0001||
        Math.abs(q[cross]-right[1]![cross])>1.0001)
      throw new LayoutGap(id,"Only matching straight sides may be joined.");
  }
  bridge(lower,upper);bridge(upper,lower);
  return lower.slice(1,-1).concat(upper.slice(1,-1));
}
function contour(path:Knot[]){
  const first=path.findIndex(p=>!p.curve);
  if(first<0)throw new LayoutGap("assembly","A connector needs a straight edge.");
  const list=path.slice(first).concat(path.slice(0,first));
  return list.map((p,i)=>(i?(p.curve?"C"+p.curve+" ":"L"):"M")+xy(p)).join("")+"Z";
}
export function reinforced(parts:Piece[]){
  const first=parts[0];
  if(!first||!first.assembly||parts.some(m=>m.assembly!==first.assembly))
    throw new LayoutGap("assembly","Reinforce one assembled owner at a time.");
  // A fixed radical meets its rule on a curved overhang. It has no
  // vertical seams and retains the font's curved terminal.
  if(parts.length===2&&parts[1]!.kind==="rule")return parts.map(placed).join("");
  let current=rings(first);
  for(const m of parts.slice(1)){
    const next=rings(m);
    if(next.length!==current.length)throw new LayoutGap(m.id,"Connector contour counts differ.");
    current=current.map((path,i)=>sew(m.id,path,next[i]!,m.kind==="rule"?"x":"y"));
  }
  return current.map(contour).join("");
}
