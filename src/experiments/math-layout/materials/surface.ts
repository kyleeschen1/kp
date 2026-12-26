import {sectionHeight,SECTION_IDS} from "../../../animation-player/section-model.ts";
import {sectionGraph} from "../../../animation-player/section-projection.ts";
import {projectGraphPoints3DToWebGLScreen} from "../../../rendering/graph-webgl.ts";
import {sectionSample} from "../cartesian/section.ts";

// A second projection of the Cartesian notebook's saddle. For this fixed
// positive azimuth, both grid coordinates increase towards the camera.
// Paint opaque tiles in that order so the near lip covers the back mesh.
export function saddle(){
  const state=sectionSample(1,0);
  const graph=sectionGraph(state,520,520);
  const {y:cut,denominator}=state.source;
  const count=18,step=6/count;
  const axis=Array.from({length:count+1},(_,i)=>-3+step*i);
  const positions=axis.flatMap(y=>axis.map(x=>({x,y,z:sectionHeight(x,y,denominator)})));
  const points=projectGraphPoints3DToWebGLScreen(graph,positions,{
    ...graph.camera,azimuthDegrees:69,elevationDegrees:33
  });
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const minX=Math.min(...xs),minY=Math.min(...ys);
  const width=Math.max(...xs)-minX,height=Math.max(...ys)-minY;
  function xy(i:number,j:number){
    const p=points[j*axis.length+i]!;
    return (p.x-minX).toFixed(2)+" "+(p.y-minY).toFixed(2);
  }
  let tiles="";
  for(let j=0;j<count;j++){
    for(let i=0;i<count;i++){
      const d=[xy(i,j),xy(i+1,j),xy(i+1,j+1),xy(i,j+1)].join("L");
      tiles+=`<path d="M${d}Z"/>`;
    }
  }
  const slice=axis.indexOf(cut);
  const section=axis.map((_,i)=>xy(i,slice)).join("L");
  return `<svg class="saddle drawing" role="img" aria-label="Saddle surface with the section at y = 1"
    viewBox="-10 -10 ${width+20} ${height+20}">
    <g class="mesh context" data-entity="${SECTION_IDS.surface}">${tiles}</g>
    <path class="subject cut" data-entity="${SECTION_IDS.curve}" d="M${section}"/>
  </svg>`;
}
