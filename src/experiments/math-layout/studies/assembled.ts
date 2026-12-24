import {LayoutGap} from "../layout-values.ts";
import {extent,ink,type Piece} from "../face/box.ts";
import {face,vertical} from "../face/math-face.ts";
import {joins} from "../face/stretch.ts";
import {placed} from "../face/joined-ink.ts";

type Glyph=Extract<Piece,{kind:"glyph"}>;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function spanOf(parts:readonly Piece[]){
  const b=extent(parts);
  return b.bottom-b.top;
}

// This study only moves a straight shaft between two fixed caps. Each
// count has its own legal interval from the actual OpenType connectors.
// No delimiter choice, layout or outline matching happens during seek.
export function prepareShaft(id:string,from:Piece[],to:Piece[]){
  const ends=[from,to].map(items=>{
    const glyphs=items.filter((m):m is Glyph=>m.kind==="glyph");
    const roof=items.find(m=>m.kind==="rule");
    const base=glyphs[0];
    if(!base||glyphs.length<3||items.some(m=>m.assembly!==id||m.size!==1)||
        glyphs.some(m=>m.x!==base.x||m.symbol!==base.symbol)||
        !["[","]","√"].includes(base.symbol)||
        items.length!==glyphs.length+Number(base.symbol==="√")||
        !!roof!==(base.symbol==="√"))
      throw new LayoutGap(id,"Choose one assembled bracket or radical with a straight extension.");
    return {base,roof,glyphs,span:spanOf(glyphs),bottom:ink(base).bottom};
  });
  const a=ends[0]!,b=ends[1]!;
  const recipe=vertical(a.base.symbol,id).parts;
  if(!recipe||recipe.length!==3||!recipe[1]!.extend||recipe[0]!.extend||recipe[2]!.extend)
    throw new LayoutGap(id,"Expected a single repeatable straight shaft.");
  const [bottom,middle,top]=recipe;
  for(const {glyphs,roof,base} of ends){
    if(glyphs.some((m,i)=>m.glyph.id!==(i===0?bottom:i===glyphs.length-1?top:middle)!.glyph.id)||
        (roof&&(roof.symbol!=="radical roof"||Math.abs(roof.x-base.x-base.glyph.width)>1e-8||
          Math.abs(ink(roof).top-ink(glyphs.at(-1)!).top)>1e-8)))
      throw new LayoutGap(id,"The terminal ink must join the cap.");
  }
  const series:{pieces:typeof recipe;marks:Glyph[];max:number[];short:number;long:number}[]=[];
  for(let k=Math.min(a.glyphs.length,b.glyphs.length);k<=Math.max(a.glyphs.length,b.glyphs.length);k++){
    const pieces=[bottom!,...Array.from({length:k-2},()=>middle!),top!];
    const marks=[a.base,...Array.from({length:k-2},()=>a.glyphs[1]!),a.glyphs.at(-1)!];
    const max=pieces.slice(1).map((part,i)=>Math.min(pieces[i]!.end,part.start));
    const total=pieces.reduce((n,s)=>n+s.span,0);
    series.push({pieces,marks,max,short:total-max.reduce((x,y)=>x+y,0),long:total-face.minOverlap*(k-1)});
  }
  function frame(t:number){
    const span=mix(a.span,b.span,t);
    const seriesAt=series.find(s=>s.long+1e-9>=span&&s.short-1e-9<=span);
    if(!seriesAt||!Number.isFinite(t)||t<0||t>1)
      throw new LayoutGap(id,"No supported shaft length at this time.");
    const {pieces,marks,max,long}=seriesAt;
    const overlaps=joins(max,Math.max(0,long-span));
    const x=mix(a.base.x,b.base.x,t);
    let y=mix(a.bottom,b.bottom,t);
    const members:Piece[]=marks.map((m,i)=>{
      const mark={...m,id:id+".piece"+i,occurrence:id+".piece"+i,x,y:y-m.glyph.depth};
      y-=pieces[i]!.span-(overlaps[i]??0);
      return mark;
    });
    if(a.roof&&b.roof)members.push({...a.roof,x:mix(a.roof.x,b.roof.x,t),
      y:y+a.roof.height/2,width:mix(a.roof.width,b.roof.width,t)});
    return {members,overlaps,span};
  }
  return {id,frame,outline(t:number){
    const {members}=frame(t);
    return {d:members.map(placed).join(""),count:members.length};
  }};
}
