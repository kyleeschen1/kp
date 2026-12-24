import { projectGraphPoint } from "../../../rendering/graph-2d-scene.ts";
import type { Graph2DObject, GraphPoint2D } from "../../../semantic/graph.ts";
import { validateKpCrossViewCorrespondenceMap, type KpCrossViewCorrespondenceMap }
  from "../../../tutorial/cross-view-correspondence.ts";
import { LayoutGap } from "../layout-values.ts";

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
