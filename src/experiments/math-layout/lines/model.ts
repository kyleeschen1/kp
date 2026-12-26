import {compileExpression} from "../../../math/expression.ts";
import {projectGraphPoint} from "../../../rendering/graph-2d-scene.ts";
import type {Graph2DObject} from "../../../semantic/graph.ts";
import {palette,quadratic} from "../parabola/source.ts";
import {columns} from "../materials/model.ts";

export const inks={
  parchment:palette.ink,soft:"#CCC8BD",ivory:"#C9C5B8",aged:"#C2BEB2"
} as const;

export const options={
  detail:["qualitative","quantitative","reference"],
  field:columns,
  lines:["fine","previous"],
  stroke:["none","thin","previous"],
  ink:["parchment","soft","ivory","aged"],
  numbers:["upright","slanted","small"]
} as const;
export type Setting=keyof typeof options;
export type Selection={[K in Setting]:typeof options[K][number]};
export const initial:Selection={
  detail:"qualitative",field:"both",lines:"fine",stroke:"thin",ink:"ivory",numbers:"small"
};
export function read(params:URLSearchParams):Selection{
  function value<T extends string>(name:Setting,choices:readonly T[],fallback:T){
    return choices.find(v=>v===params.get(name))??fallback;
  }
  return {
    detail:value("detail",options.detail,initial.detail),
    field:value("field",options.field,initial.field),
    lines:value("lines",options.lines,initial.lines),
    stroke:value("stroke",options.stroke,initial.stroke),
    ink:value("ink",options.ink,initial.ink),
    numbers:value("numbers",options.numbers,initial.numbers)
  };
}

const evaluate=compileExpression(quadratic);
export const input=2;
export const height=evaluate({x:input});
export const descriptions={
  qualitative:"Upward-opening parabola, f of x equals x squared divided by two.",
  quantitative:`The input ${input} projects to a height of ${height} on the parabola.`,
  reference:`The parabola on a unit grid with the point (${input}, ${height}) marked.`
};

// The viewport crops outer columns on phones. Detail never changes
// the projection, so the axes, point and curve have one shared origin.
export function geometry(){
  const width=710,heightPx=392,pitch=52;
  const frame:Graph2DObject={
    id:"cartesian-lines",type:"graph-2d",label:"Half the square",xAxisId:"x",yAxisId:"y",
    width,height:heightPx,xDomain:[-width/(2*pitch),width/(2*pitch)],
    yDomain:[(255-heightPx)/pitch,255/pitch]
  };
  const point=(x:number,y:number)=>projectGraphPoint(frame,{x,y});
  const o=point(0,0),mark=point(input,height);
  const onCurve=(x:number)=>point(x,evaluate({x}));
  const left=onCurve(-4),right=onCurve(4);
  // The quadratic's midpoint is the vertex. Its exact Bézier control
  // lies as far below the vertex as the endpoints lie above it.
  const curve=`M${left.x} ${left.y}Q${o.x} ${2*o.y-left.y} ${right.x} ${right.y}`;
  return {width,height:heightPx,o,mark,curve,point};
}
