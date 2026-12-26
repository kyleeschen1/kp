import { createGraph3DObject } from "../semantic/graph.ts";
import { projectGraphPoints3DToWebGLScreen } from "../rendering/graph-webgl.ts";
import { createSectionGeometry, SECTION_ROLE } from "./section-model.ts";
import type { SectionPlaybackSnapshot } from "./section-playback.ts";

export function sectionGraph(state: SectionPlaybackSnapshot, width: number, height: number) {
  if (![width, height].every(n => Number.isFinite(n) && n > 0 && n <= 8192)) throw new Error("Section viewport must be positive and at most 8192 pixels.");
  return createGraph3DObject({ id: state.source.id, label: "Saddle section", xAxisId: "saddle-section:x",
    yAxisId: "saddle-section:y", zAxisId: "saddle-section:z", xDomain: [-3, 3], yDomain: [-3, 3], zDomain: [-3, 3],
    width, height, surfaceMode: "mesh", surfaceQuality: "balanced", camera: {
      azimuthDegrees: state.frame.camera.azimuth, elevationDegrees: state.frame.camera.elevation,
      origin: [width / 2, height / 2], scale: Math.min(width, height) / 9.3 } });
}
const geometry = createSectionGeometry();
/** Group retained segments by role so an SVG reading has one continuous
 * curve, with the same coordinates as the GPU even without scripting. */
export function sectionPaths(graph: ReturnType<typeof createGraph3DObject>, y:number, offset:number, denominator:number){
  const paths={curve:"",axes:"",grid:"",outline:""};
  const xy=(p:{x:number;y:number})=>p.x.toFixed(3)+" "+p.y.toFixed(3);
  const points:{x:number;y:number;z:number}[]=[];
  for(let i=0;i<geometry.length;i+=7){
    for(const index of [i,i+3]){
      const z=geometry[index+2]!;
      points.push({x:geometry[index]!,y,z:geometry[i+6]===SECTION_ROLE.curve?(z+offset)*4/denominator:z});
    }
  }
  const screen=projectGraphPoints3DToWebGLScreen(graph,points);
  for(let i=0;i<geometry.length;i+=7){
    const role=geometry[i+6]!,j=i/7*2;
    const key=role===SECTION_ROLE.curve?"curve":role===SECTION_ROLE.grid?"grid":role===SECTION_ROLE.outline?"outline":"axes";
    if(key!=="curve"||!paths.curve)paths[key]+="M"+xy(screen[j]!);
    paths[key]+="L"+xy(screen[j+1]!);
  }
  return paths;
}
