import data from "../../../assets/fonts/kp-equation/kp-equation-outlines.generated.json" with { type:"json" };
import { LayoutGap } from "../layout-values.ts";

const paths:Readonly<Record<string,string>>=data;
export function outline(id:string,path:string){
  if(!Object.hasOwn(paths,id))throw new LayoutGap(path,"No KP Equation outline for "+id+".");
  return paths[id]!;
}
