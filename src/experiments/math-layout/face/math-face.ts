import data from "../../../assets/fonts/kp-equation/kp-equation-metrics.generated.json" with { type:"json" };
import { LayoutGap } from "../layout-values.ts";

type Bounds={
  advance:number;bearing:number;italic:number;
  left:number;right:number;top:number;bottom:number;
};
type Variant={id:string;span:number};
export type Extension=Variant & {start:number;end:number;extend:boolean};
export type Depth=0|1|2;

const units=data.units;
const roman:Readonly<Record<string,string>>=data.roman;
const variables:Readonly<Record<string,string>>=data.variables;
const forms:Readonly<Record<string,readonly string[]>>=data.script;
const metrics:Readonly<Record<string,Bounds>>=data.glyphs;
const variants:Readonly<Record<string,readonly Variant[]>>=data.variants;
const assemblies:Readonly<Record<string,readonly Extension[]>>=data.parts;
export const face=Object.freeze({
  name:data.face,derivedFrom:data.derivedFrom,units,constants:Object.freeze(data.constants),
  minOverlap:data.minOverlap/units,sourceSha256:data.sourceSha256,
  glyphCount:Object.keys(metrics).length
});
export function em(key:Exclude<keyof typeof face.constants,
  "ScriptPercentScaleDown"|"ScriptScriptPercentScaleDown"|"RadicalDegreeBottomRaisePercent">){
  return face.constants[key]/units;
}
export function scriptScale(depth:Depth){
  return depth===0?1:depth===1?face.constants.ScriptPercentScaleDown/100:face.constants.ScriptScriptPercentScaleDown/100;
}
export function measure(id:string,path:string){
  if(!Object.hasOwn(metrics,id))throw new LayoutGap(path,"No KP Equation metrics for "+id+".");
  const m=metrics[id]!;
  // Font y increases upward. Layout uses a downward offset from each
  // baseline, including signed positions for ink entirely on one side.
  return {id,width:m.advance/units,italic:m.italic/units,bearing:m.bearing/units,
    left:m.left/units,right:m.right/units,rise:m.top/units,depth:-m.bottom/units};
}
export type Measured=ReturnType<typeof measure>&{
  angle?:{source:string;opens:boolean;advance:number;lift:number};
};
export function lookup(char:string,path:string,depth:Depth=0,style:"variable"|"upright"="variable"){
  const c=char==="-"?"−":char;
  const names=style==="variable"&&Object.hasOwn(variables,c)?variables:roman;
  if([...c].length!==1||!Object.hasOwn(names,c))
    throw new LayoutGap(path,`No KP Equation glyph for “${char}”. Supply a supported symbol or extend the font subset.`);
  const name=names[c]!;
  return measure(depth&&Object.hasOwn(forms,name)?forms[name]![depth-1]??name:name,path);
}
export function vertical(char:string,path:string){
  if(!Object.hasOwn(variants,char))throw new LayoutGap(path,"No vertical variants for "+char+".");
  const list=variants[char]!;
  const parts=Object.hasOwn(assemblies,char)?assemblies[char]!:undefined;
  return {
    sizes:list.map(v=>({glyph:measure(v.id,path),span:v.span/units})),
    parts:parts?.map(p=>({glyph:measure(p.id,path),span:p.span/units,
      start:p.start/units,end:p.end/units,extend:p.extend}))
  };
}
export function operatorGlyph(char:string,path:string,display:boolean){
  const threshold=display?em("DisplayOperatorMinHeight"):0;
  const variant=vertical(char,path).sizes.find(item=>item.span>=threshold);
  if(!variant)throw new LayoutGap(path,"No sufficiently large operator variant for "+char+".");
  return variant.glyph;
}
