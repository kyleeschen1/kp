import {part} from "../course/proof-tracks.ts";
import {face} from "../face/math-face.ts";
import {ink} from "../face/box.ts";
import {glyphPath} from "../face/paint.ts";
import {typeset} from "../face/typeset.ts";
import {LayoutGap} from "../layout-values.ts";
import {prepareOrder,type Plan,type Poses} from "./shared-proof.ts";

export type Unit="glyph"|"expression"|"scene";
export const methods=["paths","glyphs","symbol"] as const;
export type Method=typeof methods[number];

type Drawing=Pick<Plan,"rise"|"depth"|"width"|"material"|"sample">;
function settled(unit:Exclude<Unit,"scene">):Drawing{
  const base=part("base","x");
  const n=unit==="glyph"?base:{base,sup:{base:part("exponent","x"),sup:part("upper","x")}};
  const box=typeset(n);
  const material:Plan["material"]=new Map();
  const frame:Poses=[];
  for(const m of box.marks){
    const key=m.occurrence,part=m.roles[0]!;
    material.set(key,{key,part,mark:m});
    frame.push({key,part,x:m.x-box.width/2,y:m.y,sx:m.size,sy:m.size,opacity:1});
  }
  return {rise:box.rise+.16,depth:box.depth+.16,width:box.width+.32,material,sample:()=>frame};
}
export function specimen(unit:Unit){
  const drawing:Drawing=unit==="scene"?prepareOrder("fg").plan:settled(unit);
  const {width,rise,depth}=drawing;
  const bounds={x:-width/2,y:-rise,width,height:rise+depth};
  const viewBox=[bounds.x,bounds.y,width,bounds.height].join(" ");
  const shapes=new Map<string,{ordinal:number;d:string}>();
  const entries=new Map([...drawing.material].map(([key,{mark,part}],index)=>{
    if(mark.kind!=="glyph"||mark.glyph.angle||mark.assembly)
      throw new LayoutGap(key,"Compare ordinary glyphs from a single face.");
    // A code point alone does not identify an optical outline.
    const id=mark.glyph.id;
    let shape=shapes.get(id);
    if(!shape){
      shape={ordinal:shapes.size,d:glyphPath(mark.glyph,key)};
      shapes.set(id,shape);
    }
    return [key,{part,mark,shape,id,key,index,variable:"--ink-"+index}];
  }));
  function describe(p:number){
    if(unit==="glyph")return "Lowercase x";
    if(unit==="expression")return "x raised to the power of x raised to x";
    return p===0?"f of g of x":p<.5?"Giving both places the same input":p===.5?"Square g of x and add g of x":
      p<1?"Replacing both uses with x plus one":"Square the sum of x and one, then add that sum";
  }
  return {unit,drawing,bounds,viewBox,shapes,entries,describe};
}
export type Specimen=ReturnType<typeof specimen>;

export function hitInput(spec:Specimen,frame:Poses,x:number,y:number,cropped:boolean,
  contains:(shape:number,d:string,x:number,y:number)=>boolean){
  if(cropped&&x>=0)return [];
  const hits=[];
  for(const pose of frame){
    if(!pose.opacity||!pose.sx||!pose.sy)continue;
    const entry=spec.entries.get(pose.key)!;
    if(pose.sx!==pose.sy)throw new LayoutGap(pose.key,"Provide an inverse for the nonuniform placement.");
    const b=ink({...entry.mark,x:pose.x,y:pose.y,size:pose.sy});
    if(x<b.left||y<b.top||x>b.right||y>b.bottom)continue;
    const {ordinal,d}=entry.shape;
    if(contains(ordinal,d,(x-pose.x)*face.units/pose.sx,(pose.y-y)*face.units/pose.sy))hits.push(entry);
  }
  return hits;
}
