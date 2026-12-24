import { projectGraphPoint } from "../../../rendering/graph-2d-scene.ts";
import type { Graph2DObject, GraphPoint2D } from "../../../semantic/graph.ts";
import { planKpEquationMotionPathBetweenPoints, sampleKpEquationMotionPath } from "../../../rendering/equation-motion-path-planner.ts";
import { validateKpCrossViewCorrespondenceMap, type KpCrossViewCorrespondenceMap }
  from "../../../tutorial/cross-view-correspondence.ts";
import type { Notation } from "../cases.ts";
import { LayoutGap, layout } from "../layout.ts";

export type Reading = "slope"|"distance";
export type Location = "triangle"|"vertical"|"same";
const graph: Graph2DObject = {id:"PQ",type:"graph-2d",label:"Directed segment",xAxisId:"x",yAxisId:"y",
  xDomain:[0,6],yDomain:[0,7],width:228,height:266};
export const project = (point:GraphPoint2D) => projectGraphPoint(graph, point);

const vertical = "change.y";
const contexts = ["triangle","slope","distance"] as const;
export function linksForTriangle(): KpCrossViewCorrespondenceMap {
  const map: KpCrossViewCorrespondenceMap = {
    id:"triangle.to.readings",
    identities:[{id:vertical,meaning:"Signed vertical displacement from P to Q", memberIds:contexts}],
    members:contexts.map(id=>({id,viewId:id,selectorId:id+".dy",role:id==="triangle"?"leg":
      id==="slope"?"numerator":"squared component"})),
    correspondences:contexts.slice(1).map(id=>({id:"triangle."+id, sourceMemberId:"triangle",targetMemberId:id,
      kind:"representation-to-representation", reversible:true,
      summary:id==="slope"?"Move the label to the numerator.":"Keep a second reading of the signed quantity."}))
  };
  const error=validateKpCrossViewCorrespondenceMap(map)[0];
  if (error) throw new LayoutGap(error.path,error.message);
  return map;
}

const base={x:1,y:2};
const others={triangle:{x:4,y:6},vertical:{x:1,y:6},same:base};
export function directed(kind:Location,reversed:boolean) {
  const [P,Q] = reversed ? [others[kind],base] as const : [base,others[kind]] as const;
  const dx = Q.x-P.x, dy = Q.y-P.y;
  const slope = dx===0 ? {kind:"undefined",reason:dy===0?"The two points coincide.":"The segment is vertical."} as const :
    {kind:"ratio",rise:dx<0?-dy:dy,run:Math.abs(dx),value:dy/dx} as const;
  return {P,Q,dx,dy,slope,distance:Math.hypot(dx,dy),start:project(P),end:project(Q)};
}
export type Segment=ReturnType<typeof directed>;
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
