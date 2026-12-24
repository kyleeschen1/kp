import {part,row,fraction} from "../course/proof-tracks.ts";
import {typeset} from "../face/typeset.ts";
import type {Piece} from "../face/box.ts";
import {LayoutGap} from "../layout-values.ts";

const ease=(p:number)=>p<=0?0:p>=1?1:p*p*(3-2*p);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const power={base:"b",sup:"2"};
export function expression(step:"full"|"held"|"released"){
  const pair=(role:string)=>step==="held"?{phantom:power}:part(role,power);
  const top=step==="released"?part("a","a"):row(part("a","a"),pair("top"));
  const bottom=step==="released"?part("one","1"):pair("bottom");
  return row(part("value","Q"),part("equals","="),part("root",{root:fraction("divide",top,bottom)}),
    part("add","+"),part("tail",{base:"v",sub:"j"}));
}

export function reservation(){
  const full=typeset(expression("full")),held=typeset(expression("held")),end=typeset(expression("released"));
  const index=(marks:Piece[])=>new Map(marks.map(m=>[m.occurrence,m]));
  const before=index(full.marks),vacant=index(held.marks),after=index(end.marks);
  if(full.width!==held.width||full.rise!==held.rise||full.depth!==held.depth)
    throw new LayoutGap("space","The vacancy must preserve all three layout dimensions.");
  const tracks=[...new Set([...before.keys(),...after.keys()])].map(key=>{
    const a=before.get(key),b=after.get(key),mark=(a??b)!;
    if(a&&b){
      const ghost=vacant.get(key);
      if(!ghost||ghost.x!==a.x||ghost.y!==a.y||a.kind!==b.kind||a.size!==b.size||
        a.kind==="glyph"&&(b.kind!=="glyph"||a.glyph.id!==b.glyph.id))
        throw new LayoutGap(key,"Bind the retained mark at the frozen position.");
    }else if(!["one","top","bottom"].includes(mark.roles[0]!))
      throw new LayoutGap(key,"Only the canceled factors and their unit change presence.");
    return {key,a,b,mark};
  });
  const rows=["top","bottom"].map(role=>{
    const pair=full.marks.filter(m=>m.roles[0]===role);
    if(pair.length!==2)throw new LayoutGap(role,"Use one base and its exponent in each factor.");
    return {role,x:(pair[0]!.x+pair[1]!.x)/2,y:pair[0]!.y};
  });
  const bar=held.marks.find(m=>m.symbol==="fraction bar")!;
  if(bar.kind!=="rule")throw new LayoutGap("bar","Keep a fraction rule until the replacement is seated.");
  const center=bar.x+bar.width/2;

  function sample(p:number){
    if(!(p>=0&&p<=1))throw new LayoutGap("vacancy","Choose a position on the move.");
    const remove=ease((p-.12)/.18),unit=ease((p-.32)/.14),reflow=ease((p-.5)/.44);
    const marks=tracks.map(({a,b,mark})=>{
      if(!b){
        const pivot=rows.find(r=>r.role===mark.roles[0])!;
        return {...mark,x:mix(mark.x,pivot.x,remove),y:mix(mark.y,pivot.y,remove),size:mark.size*(1-remove)};
      }
      if(!a&&b.kind==="glyph")
        return {...b,x:mix(center,b.x+b.glyph.width/2,reflow)-unit*b.glyph.width/2,size:b.size*unit};
      if(!a)throw new LayoutGap(mark.id,"The unit must be a glyph.");
      const placement={x:mix(a.x,b.x,reflow),y:mix(a.y,b.y,reflow)};
      return a.kind==="rule"&&b.kind==="rule"?{...a,...placement,width:mix(a.width,b.width,reflow)}:{...a,...placement};
    });
    return {width:mix(full.width,end.width,reflow),marks,reflow,remove,unit};
  }
  return {full,held,end,sample};
}
