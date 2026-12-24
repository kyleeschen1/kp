import mono from "../../../assets/fonts/kp-grid-mono.generated.json" with {type:"json"};
import type {Notation} from "../cases.ts";
import {composeBox,scaleBox,verified,type Piece,type Box,type Placement} from "../face/box.ts";
import {face,scriptScale} from "../face/math-face.ts";
import {glyphPath} from "../face/paint.ts";
import {scripts} from "../face/stack.ts";
import {typeset} from "../face/typeset.ts";
import {LayoutGap} from "../layout-values.ts";

export type Typeface="equation"|"mono";
export const fingerprint={equation:face.sourceSha256,mono:mono.source};
const shapes:Readonly<Record<string,typeof mono.shapes.x>>=mono.shapes;

function alternate(s:string){
  const m=shapes[s==="-"?"−":s];
  if(!m||mono.units!==face.units)throw new LayoutGap(s,"Supply a measured Mono grid glyph at the same units per em.");
  return m;
}
export function pencil(type:Typeface,mark:Piece){
  if(mark.kind!=="glyph"||mark.assembly||mark.glyph.angle)throw new LayoutGap(mark.id,"Use an ordinary power-grid glyph.");
  if(type==="equation")return glyphPath(mark.glyph,mark.id);
  const item=alternate(mark.symbol);
  if(item.id!==mark.glyph.id)throw new LayoutGap(mark.id,"This outline does not match the placement.");
  return item.d;
}

// The Mono control covers a coefficient followed by a single power.
// Keep KP's script shifts and each semantic occurrence. The horizontal
// advances and ink bounds come from the measured second face.
function monoPower(box:Box){
  const first=box.marks.findIndex(m=>m.level===1);
  if(first<1||box.marks.some((m,i)=>m.kind!=="glyph"||m.level!==(i<first?0:1)))
    throw new LayoutGap("power","Bind one superscript after the optional coefficient and base.");
  function line(items:Piece[]){
    let offset=0;
    const parts:Placement[]=[];
    for(const m of items){
      if(m.kind!=="glyph")throw new LayoutGap(m.id,"Only a glyph can become a Mono digit.");
      const v=alternate(m.symbol);
      const glyph={id:v.id,width:v.width/mono.units,left:v.left/mono.units,right:v.right/mono.units,
        rise:v.rise/mono.units,depth:v.depth/mono.units,italic:0,bearing:v.left/mono.units};
      const mark={...m,glyph,size:1,x:0,y:0};
      parts.push([{...glyph,marks:[mark]},offset,0]);
      offset+=glyph.width;
    }
    return composeBox(offset,parts);
  }
  const coefficient=line(box.marks.slice(0,first-1));
  const base=line(box.marks.slice(first-1,first)),sup=line(box.marks.slice(first));
  const power=scripts(base,scaleBox(sup,scriptScale(1)),undefined,false);
  return composeBox(coefficient.width+power.width,[[coefficient,0,0],[power,coefficient.width,0]]);
}
export function powerParts(type:Typeface,space:number,shared:boolean){
  const memo=new Map<string,Box>();
  let made=0;
  function part(n:Notation,path:string){
    const key=shared?path+"/"+JSON.stringify(n):"";
    const hit=memo.get(key);
    if(hit)return hit;
    const box=typeset(n,{path});
    const result=type==="mono"?monoPower(box):box;
    if(shared)memo.set(key,result);
    made++;
    return result;
  }
  function layout(n:Notation){
    if(typeof n==="string"||!("row" in n))throw new LayoutGap("power","Prepare a row of powers.");
    const end=n.row.length-1,tail=n.row[end]!;
    if(typeof tail==="string"||!("part" in tail)||tail.part!=="fixed")
      throw new LayoutGap("power","Keep the second power constant at each step.");
    // The only join is two ordinary scripted atoms. There is no binary
    // operator, variable pair or implicit kern across this boundary.
    const a=part({row:n.row.slice(0,end)},"root");
    const b=part(tail,"root."+end);
    const x=a.width+space;
    return verified(composeBox(x+b.width,[[a,0,0],[b,x,0]],b.italic),"power");
  }
  return {layout,count:()=>made};
}
