import {createGraph3DObject,type GraphPoint3D} from "../../../semantic/graph.ts";
import {projectGraphPoints3DToWebGLScreen} from "../../../rendering/graph-webgl.ts";
import {cameras,type Sample,type View} from "./paint-sample.ts";

export const graph=createGraph3DObject({
  id:"slot-anchors",label:"Projected factor centers",xAxisId:"slot.x",yAxisId:"slot.y",zAxisId:"slot.z",
  xDomain:[-5,5],yDomain:[-2,2],zDomain:[-3,3],width:480,height:240,
  camera:{scale:50,origin:[240,120],azimuthDegrees:90,elevationDegrees:0}
});
export const radius=.35;
export const cameraAt=(view:View)=>({...graph.camera,...cameras[view]});
export function points(state:Sample,view:View){
  const world=(a:{x:number;y:number}):GraphPoint3D=>({
    x:a.x-state.width/2,y:0,z:-a.y-(state.rise-state.depth)/2
  });
  const rule=world({x:state.rule.x+state.rule.width/2,y:state.rule.y});
  const scene=state.anchors.map(world);
  const camera=cameraAt(view);
  const projected=projectGraphPoints3DToWebGLScreen(graph,scene,camera);
  const anchors=state.anchors.map((a,i)=>{
    const position=projected[i]!;
    // A back label loses its pointer target when another disc covers
    // the center. The flat panels still expose both branches.
    const covered=projected.some((b,j)=>j!==i&&state.anchors[j]!.opacity>0&&
      b.depth>position.depth&&Math.hypot(b.x-position.x,b.y-position.y)<radius*camera.scale);
    return {...a,position,world:scene[i]!,covered};
  });
  return {anchors,rule,camera};
}
