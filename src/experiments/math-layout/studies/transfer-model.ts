import {part,row,fraction} from "../course/proof-tracks.ts";
import {typeset} from "../face/typeset.ts";
import {directed,linksForTriangle,type Location,type Reading} from "../night/directed.ts";
import {LayoutGap} from "../layout-values.ts";
import {smooth,windowProgress} from "../../../rendering/equation-linear-rearrangement-frame.ts";

export type Route=Reading|"table";
const signs=(n:number)=>String(n).replace("-","−");
const weight=4;
export function transfer(route:Route,location:Location,reversed:boolean){
  const segment=directed(location,reversed);
  const {slope,dx,dy,distance}=segment;
  if(route==="slope"&&slope.kind==="undefined")
    return {kind:"undefined",message:slope.reason+" Δx = 0, so there is no slope to fill in.",segment} as const;
  const table=route==="table",label=table?String(weight):"Δy",payload=typeset(label);
  const piece=part("inlet",label);
  const weighted=(withFactor:boolean)=>row(part("start","S="),part("root",{root:
    fraction("divide",row(...withFactor?[piece]:[],part("argument",{base:"x",sup:"2"})),part("divisor","n"))}),
    part("tail","+c"));
  const final=table?weighted(true):route==="slope"?row("m=",{numerator:piece,denominator:"Δx"}):
    row("d=",{root:row({base:"(Δx)",sup:"2"},"+",{base:row("(",piece,")"),sup:"2"})});
  const box=typeset(final),empty=table?typeset(weighted(false)):box;
  const slot=box.marks.filter(m=>m.roles.includes("inlet")),start=slot[0];
  if(!start||slot.length!==payload.marks.length||slot.some((m,i)=>{
    const src=payload.marks[i]!;
    return m.kind!=="glyph"||src.kind!=="glyph"||m.glyph.id!==src.glyph.id||
      m.size!==src.size||Math.abs(m.x-start.x-src.x)>1e-8||m.y-start.y!==src.y;
  }))throw new LayoutGap(route,"Reserve the unchanged label in the destination.");
  const rest=box.marks.filter(m=>!m.roles.includes("inlet")).map(end=>{
    const begin=empty.marks.find(m=>m.occurrence===end.occurrence);
    if(!begin||begin.kind!==end.kind||begin.kind==="glyph"&&(end.kind!=="glyph"||end.glyph.id!==begin.glyph.id))
      throw new LayoutGap(end.id,"Choose a compatible receiving form.");
    return {begin,end};
  });
  const signed=`Δy = ${signs(dy)} and Δx = ${signs(dx)}.`;
  const origin=table?"weights.k":linksForTriangle().identities[0]!.id;
  const message=table?"Use the weight 4 on x² before dividing by the positive count n. The neighboring terms make room first.":
    route==="slope"&&slope.kind==="ratio"?`${signed} Their ratio is ${slope.rise}/${slope.run}.`:
      `${signed} Squaring both changes gives distance ${distance}.`;
  return {kind:"ready",route,segment,origin,box,final,rest,start,payload,message,
    note:table?"Weight × 4":`Vertical change ${signs(dy)}`} as const;
}
export type Transfer=Extract<ReturnType<typeof transfer>,{kind:"ready"}>;

export function transferPhase(p:number,copy:boolean){
  if(!(p>=0&&p<=1))throw new LayoutGap("route","Choose a position on this transfer.");
  const t=smooth(windowProgress(p,.28,.78));
  const owner=t===0?"source":t===1?"receiver":"bridge";
  return {t,owner,reserve:smooth(windowProgress(p,.08,.26)),release:copy?0:smooth(windowProgress(p,.8,.96)),
    keep:copy,carrier:!copy||t>0} as const;
}
