import {compileExpression,constant,divide,power,variable} from "../../../math/expression.ts";
import {projectGraphPoint} from "../../../rendering/graph-2d-scene.ts";
import type {Graph2DObject} from "../../../semantic/graph.ts";
import {pigments} from "../basis/palette.ts";
import {row} from "../course/catalog.ts";
import {equationSvg} from "../passage/written.ts";

// Only the neutral construction inks differ from the basis palette.
const palette={
  paper:pigments.graphite, grid:"#363839", axis:"#858684", measure:"#999A97",
  ink:pigments.parchment, guide:pigments.steel, focus:pigments.brass
};
const colors=Object.entries(palette).map(([name,hex])=>"--"+name+":"+hex).join(";");

const evaluate=compileExpression(divide(power(variable("x"),2),constant(2)));
const f=(x:number)=>evaluate({x});
const n=(v:number)=>Number(v.toFixed(3));
const input=2;

function graph(){
  // The 2x reference shows thirteen equal horizontal units. Derive the
  // vertical domain from that pitch so a unit step has the same length.
  const width=668,height=323,pitch=width/13;
  const left=18.5,top=7.5,above=215.325;
  const frame:Graph2DObject={
    id:"graphite",type:"graph-2d",label:"Half the square",xAxisId:"x",yAxisId:"y",
    width,height,xDomain:[-6.5,6.5],yDomain:[(above-height)/pitch,above/pitch]
  };
  function point(x:number,y:number){
    const p=projectGraphPoint(frame,{x,y});
    return {x:n(left+p.x),y:n(top+p.y)};
  }
  const origin=point(0,0),mark=point(input,f(input));
  // A quadratic's midpoint determines its one Bezier control exactly.
  const start=point(-3,f(-3)),end=point(3,f(3));
  const control=2*origin.y-start.y;
  const curve=`M${start.x} ${start.y}Q${origin.x} ${control} ${end.x} ${end.y}`;
  return {origin,mark,curve,left,top,right:left+width,bottom:top+height,point};
}

export function parabolaPage(){
  const {origin:o,mark,curve,left,top,right,bottom,point}=graph();
  let grid="",ticks="",labels="";
  for(let i=-6;i<=6;i++){
    if(i===0)continue;
    const {x}=point(i,0);
    grid+=`M${x} ${top}V${bottom}`;
    ticks+=`M${x} ${o.y-4.3}v8.6`;
    labels+=`<text x="${x}" y="${o.y+23}">${i}</text>`;
  }
  for(let i=-2;i<=4;i++){
    if(i===0)continue;
    const {y}=point(0,i);
    grid+=`M${left} ${y}H${right}`;
    if(i===-2)continue;
    ticks+=`M${o.x-4.3} ${y}h8.6`;
    labels+=`<text x="${o.x-18.5}" y="${y+4.8}">${i}</text>`;
  }
  const pair=row("("+input+",",{space:"thin"},String(f(input))+")");
  const drawing=`<svg class="graph" viewBox="0 0 709 350" preserveAspectRatio="xMidYMid slice" role="img" aria-labelledby="title description">
    <title id="title">A point on a parabola</title>
    <desc id="description">The graph of f of x equals x squared divided by two. At x = ${input}, the height is ${f(input)}. The vertex is at the origin.</desc>
    <defs><clipPath id="window"><rect x="${left}" y="${top}" width="${right-left}" height="${bottom-top}"/></clipPath></defs>
    <g class="lines" clip-path="url(#window)">
      <path class="grid" d="${grid}"/>
      <path class="axes" d="M${left} ${o.y}H${right}M${o.x} ${top}V${bottom}${ticks}"/>
      <path class="guide" d="M${o.x} ${mark.y}H${mark.x}M${mark.x} ${o.y}V${mark.y}"/>
      <path class="curve" d="${curve}"/>
    </g>
    <circle cx="${mark.x}" cy="${mark.y}" r="4.9"/>
    <g class="measure">${labels}<text x="${o.x-20}" y="${o.y+23}">0</text></g>
    <g class="notation">
      <g class="horizontal" transform="translate(668.5 197)">${equationSvg("x")}</g>
      <g transform="translate(366 11)">${equationSvg("y")}</g>
      <g class="function" transform="translate(498 16.5)">${equationSvg("f(x)")}</g>
      <g class="point" transform="translate(${mark.x+14.5} ${mark.y-21.3})">${equationSvg(pair)}</g>
    </g>
  </svg>`;
  return {colors,drawing};
}
