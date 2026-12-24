import {layout,type Box} from "../layout.ts";
export * from "./network-geometry.ts";

// This original label uses the first lab face. The topology and connection
// geometry also serve the independent KP Equation reading.
export const source=layout({base:{glyph:"t",occurrence:"rule.base"},sup:{glyph:"2",occurrence:"rule.power"}},
  "text","rule.expression");
export function project(box:Box){
  return {...box,marks:box.marks.map(m=>({...m,id:"stop.G."+m.id}))};
}
export const label=project(source);
