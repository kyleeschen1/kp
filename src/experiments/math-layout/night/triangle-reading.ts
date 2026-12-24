import { planKpEquationMotionPathBetweenPoints, sampleKpEquationMotionPath } from "../../../rendering/equation-motion-path-planner.ts";
import type { Notation } from "../cases.ts";
import { LayoutGap, layout } from "../layout.ts";
import type {Reading,Segment} from "./directed.ts";
export {directed,linksForTriangle,project,type Reading,type Segment,type Location} from "./directed.ts";
const power = (base:Notation):Notation => ({base,sup:"2"});
const variable = (part:Reading) => ({row:[{glyph:"Δ",occurrence:part+".delta"},{glyph:"y",occurrence:part+".y"}]});

export function formula(part:Reading, segment:Segment) {
  const {slope,distance}=segment;
  if (part==="slope" && slope.kind==="undefined") return;
  const expression:Notation = part==="slope" && slope.kind==="ratio" ?
    {row:["m=",{numerator:variable("slope"),denominator:"Δx"},"=",
      {numerator:String(slope.rise),denominator:String(slope.run)}]} :
    {row:["d=",{root:{row:[power("Δx"),"+",power(variable("distance"))]}},"=",String(distance)]};
  const box=layout(expression);
  const delta=box.marks.find(m=>m.occurrence===part+".delta");
  const y=box.marks.find(m=>m.occurrence===part+".y");
  const label=layout("Δy");
  if (!delta || !y || y.y!==delta.y || y.size!==1 || delta.size!==1 ||
    Math.abs(y.x-delta.x-label.marks[1]!.x)>1e-8)
    throw new LayoutGap(part,"The destination needs to fit the unchanged pair of glyphs.");
  return {box,label,anchor:delta, vacancy:{...box,marks:box.marks.filter(m=>m!==delta && m!==y)}};
}

export function trianglePlan(segment:Segment,reading:Reading,stacked:boolean) {
  const {start,end,dy}=segment;
  const origin=stacked ? {x:48,y:25} : {x:58,y:36};
  const scale=stacked ? 24 : 29;
  const slots=stacked ? {slope:{x:37,y:413},distance:{x:37,y:552}} :
    {slope:{x:464,y:121},distance:{x:464,y:285}};
  const from={ x:origin.x+end.x+13,
    y:origin.y+(start.y+end.y)/2+(dy===0?42:6) };
  const target=formula(reading,segment);
  const anchor=slots[reading];
  const to=target ? {x:anchor.x+target.anchor.x*scale,y:anchor.y+target.anchor.y*scale} : undefined;
  const path=to ? planKpEquationMotionPathBetweenPoints({id:"triangle."+reading,start:from,end:to,
    clearance:stacked?38:56,moverRadius:0,variants:stacked?["around-right"]:["arc-above"]}).selected : undefined;
  const frame=(p:number)=>{
    if (!Number.isFinite(p)||p<0||p>1) throw new LayoutGap("label","Use one progress value from 0 to 1.");
    const t = p*p*(3-2*p);
    const point = path ? sampleKpEquationMotionPath(path,t) : from;
    const copy=reading==="distance";
    return {point, parked:copy, traveling:!copy || p>0,
      destination:!!path && p===1, owner:!path || p===0?"triangle":p===1?reading:"transit"};
  };
  return {origin,scale,slots,from,to,frame,reading,segment,stacked,
    width:stacked?370:880,height:stacked?604:360};
}
