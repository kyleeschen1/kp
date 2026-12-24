import {extent,type Box,type Piece} from "../face/box.ts";
import {typeset} from "../face/typeset.ts";
import {LayoutGap} from "../layout-values.ts";
import {prepareShaft} from "./assembled.ts";
import {examples,type Structure} from "./structure-examples.ts";

const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const ease=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);
const has=(m:Piece,role:string)=>m.roles.includes(role);
function anchor(box:Box){
  const equal=box.marks.find(m=>has(m,"equals"));
  return equal?equal.x:box.width/2;
}
export function brace(box:Box,after:boolean){
  const b=extent(box.marks.filter(m=>has(m,"b")||has(m,after?"c":"a")));
  return {left:b.left,right:b.right};
}
export function bracePath(left:number,right:number){
  const mid=(left+right)/2;
  return `M${left} .16 q0 .18 .19 .18 H${mid-.17} q.15 0 .17 .17 q.02 -.17 .17 -.17 H${right-.19} q.19 0 .19 -.18`;
}

export function structureMotion(name:Structure){
  const example=examples[name];
  const source=example.expression(false),target=example.expression(true);
  const a=typeset(source),b=typeset(target);
  const groups=(v:Box)=>new Set(v.marks.flatMap(m=>m.assembly?[m.assembly]:[]));
  const ids=new Set([...groups(a),...groups(b)]);
  const shafts=[...ids].map(id=>prepareShaft(id,a.marks.filter(m=>m.assembly===id),b.marks.filter(m=>m.assembly===id)));
  const original=new Map(a.marks.filter(m=>!m.assembly).map(m=>[m.occurrence,m]));
  const flight=name==="fraction"?a.rise+a.depth+.22:0;
  const cover=name==="absolute"?a.rise+a.depth+.15:name==="power"?.5:0;
  const tracks=b.marks.filter(m=>!m.assembly).map(to=>{
    const from=original.get(to.occurrence),id=to.occurrence;
    if(!from){
      if(!to.roles[0]?.startsWith("entry."))throw new LayoutGap(id,"Name the new entries.");
      return {to,color:true,sample(p:number){
        const t=ease((p-.56)/.38);
        const y=to.y+(1-t)*(name==="balance"?-.3:.28);
        return {x:to.x,y,opacity:t};
      }};
    }
    original.delete(id);
    if(from.size!==to.size||(from.kind==="rule"?
        to.kind!=="rule"||from.width!==to.width||from.height!==to.height:
        to.kind!=="glyph"||from.glyph.id!==to.glyph.id))
      throw new LayoutGap(id,"The entire retained piece must match.");
    const exchanged=has(to,"half")||has(to,"thirds");
    const bound=has(to,"lower")||has(to,"upper");
    const crossing=has(to,"square")||has(to,"absolute")&&to.id.endsWith(".right");
    const color=exchanged||bound||crossing||has(to,"index");
    const lift=exchanged?(has(to,"half")?-flight:flight):crossing?-cover:0;
    return {to,color,sample(p:number,t:number){
      const horizontal=lift?ease((p-.26)/.48):name==="limits"?ease((p-.38)/.55):t;
      const vertical=bound?ease(p/.38):t;
      const away=ease(p/.26)-ease((p-.74)/.26);
      return {x:mix(from.x,to.x,horizontal),y:mix(from.y,to.y,vertical)+lift*away,opacity:1};
    }};
  });
  if(original.size)throw new LayoutGap(name,"A surviving piece needs a destination.");
  const first=brace(a,false),last=brace(b,true);
  const start=anchor(a),end=anchor(b);
  function sample(p:number){
    if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap(name,"Use a position from zero to one.");
    const t=name==="matrix"||name==="radical"||name==="balance"?ease(p/.69):ease(p);
    return {offset:-mix(start,end,t),t,poses:tracks.map(v=>v.sample(p,t)),
      brace:name==="brace"?bracePath(mix(first.left,last.left,t),mix(first.right,last.right,t)):undefined};
  }
  // Reserve the two fractions' full travel over the parentheses and
  // measure both sides of an equality from its fixed sign.
  return {name,example,source,target,a,b,shafts,tracks,sample,
    left:Math.max(start,end)+.25,right:Math.max(a.width-start,b.width-end)+.25,
    rise:Math.max(a.rise,b.rise)+flight+cover+.36,
    depth:Math.max(a.depth,b.depth,name==="brace"?.62:0)+flight+.36};
}
