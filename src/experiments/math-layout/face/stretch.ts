import { LayoutGap } from "../layout-values.ts";
import { bar,composeBox,glyphBox,space,type Box,type Placement } from "./box.ts";
import { em,face,vertical,type Depth } from "./math-face.ts";

const axis=em("AxisHeight");

// Allocate overlap equally until a connector runs out of straight ink,
// then divide the rest among the remaining joints. Opposite sides of a
// brace get identical repetitions and stay centered on the math axis.
export function joins(bounds:readonly number[],extra:number){
  const overlap=bounds.map(()=>face.minOverlap);
  for(let i=0;i<bounds.length&&extra>1e-10;i++){
    const open=bounds.map((max,j)=>max-overlap[j]!).filter(v=>v>1e-10);
    if(!open.length)break;
    const delta=Math.min(...open,extra/open.length);
    overlap.forEach((v,j)=>{if(bounds[j]!-v>1e-10)overlap[j]=v+delta;});
    extra-=delta*open.length;
  }
  return overlap;
}

export type Angles="font"|"long";
export function stretch(id:string,char:string,want:number,level:Depth,angles:Angles="font"):Box {
  if(char===".")return space();
  if(!Number.isFinite(want)||want<0||want>48)throw new LayoutGap(id,"Choose a delimiter span between 0 and 48 em.");
  const {sizes,parts}=vertical(char,id);
  const fixed=sizes.find(s=>s.glyph.rise+s.glyph.depth+1e-8>=want);
  if(fixed){
    const shape=glyphBox(id,char,fixed.glyph,level);
    const y=(shape.rise-shape.depth)/2-axis;
    return composeBox(shape.width,[[shape,0,y]]);
  }
  if(angles==="long"&&(char==="⟨"||char==="⟩")){
    // The two long straight legs of the final design have slope 5:2.
    // Translate its terminals, keeping the tip and its weight intact.
    const source=sizes.at(-1)!.glyph;
    if(want>6||Math.abs(source.rise+source.depth-3)>1e-8)
      throw new LayoutGap(id,"This extended angle needs the 3 em design and a span of at most 6 em.");
    const lift=(want-3)/2,advance=lift*2/5;
    return glyphBox(id,char,{...source,id:source.id+".long."+want,
      width:source.width+advance,right:source.right+advance,rise:source.rise+lift,depth:source.depth+lift,
      angle:{source:source.id,opens:char==="⟨",advance,lift}},level);
  }
  if(!parts?.some(p=>p.extend))throw new LayoutGap(id,"This font has no extension pieces for "+char+".");
  for(let repeat=0;repeat<=128;repeat++){
    const series=parts.flatMap(p=>Array.from({length:p.extend?repeat:1},()=>p));
    const max=series.slice(1).map((part,i)=>Math.min(series[i]!.end,part.start));
    if(max.some(v=>v<face.minOverlap))throw new LayoutGap(id,"Extension pieces have incompatible connectors.");
    const total=series.reduce((a,p)=>a+p.span,0);
    const longest=total-face.minOverlap*max.length;
    if(longest+1e-10<want)continue;
    const overlap=joins(max,longest-want);
    const height=total-overlap.reduce((x,y)=>x+y,0);
    const width=Math.max(...series.map(p=>p.glyph.width));
    let y=height/2-axis;
    const placements:Placement[]=series.map((p,i)=>{
      const b=glyphBox(id+".piece"+i,char,p.glyph,level);
      // OpenType vertical recipes are ordered from bottom to top.
      const placement:Placement=[b,(width-b.width)/2,y-b.depth];
      y-=p.span-(overlap[i]??0);
      return placement;
    });
    const out=composeBox(width,placements);
    for(const mark of out.marks)mark.assembly=id;
    return out;
  }
  throw new LayoutGap(id,"This span exceeds the supported extension count.");
}

export function wrap(id:string,left:string,right:string,body:Box,level:Depth,angles:Angles="font"):Box{
  const span=2*Math.max(body.rise-axis,body.depth+axis)+.04;
  const l=stretch(id+".left",left,span,level,angles),r=stretch(id+".right",right,span,level,angles);
  const inner=l.width+(l.width ? .045 : 0);
  const end=inner+body.width+(r.width ? .045 : 0);
  return composeBox(end+r.width,[[l,0,0],[body,inner,0],[r,end,0]]);
}

export function root(id:string,body:Box,index:Box|undefined,display:boolean,level:Depth):Box{
  const gap=em(display?"RadicalDisplayStyleVerticalGap":"RadicalVerticalGap");
  const thickness=em("RadicalRuleThickness");
  const need=body.rise+body.depth+gap+thickness;
  const sign=stretch(id+".sign","√",need,level);
  const height=sign.rise+sign.depth;
  const top=-body.rise-gap-thickness-(height-need)/2;
  const degreeX=em("RadicalKernBeforeDegree");
  const signX=index?Math.max(0,degreeX+index.width+em("RadicalKernAfterDegree")):0;
  const inside=signX+sign.width;
  const width=inside+body.width+.05;
  // The terminal cap overhangs its advance. Let it meet the roof without
  // scaling the radical or painting over the content.
  const roof=bar(id+".roof","radical roof",width-inside,thickness,level);
  const parts:Placement[]=[[sign,signX,top+sign.rise],[roof,inside,top+thickness/2],[body,inside,0]];
  if(index){
    const raise=height*face.constants.RadicalDegreeBottomRaisePercent/100;
    parts.push([index,degreeX,top+height-raise-index.depth]);
  }
  const out=composeBox(width,parts);
  for(const m of out.marks)
    if(m.id===id+".roof"||m.id.startsWith(id+".sign"))m.assembly=id+".radical";
  out.rise=Math.max(out.rise,-top+em("RadicalExtraAscender"));
  return out;
}
