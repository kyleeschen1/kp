import {projectGraphPoint} from "../../../rendering/graph-2d-scene.ts";
import type {Graph2DObject} from "../../../semantic/graph.ts";
import {orders} from "../course/composition.ts";
import {number} from "../night/dom.ts";
import {LayoutGap} from "../layout-values.ts";
import {evaluateRow,type TestInput} from "./definition.ts";

type Rule="f"|"g";
const axes=(rule:Rule):Graph2DObject=>({
  id:"composition."+rule,type:"graph-2d",label:rule+" on the real line",xAxisId:"input",yAxisId:"output",
  xDomain:rule==="g"?[-5,6]:[-4,6.4],yDomain:rule==="g"?[-5,7.5]:[-4,48],width:252,height:146
});
const shorten=(n:number)=>Number(n.toFixed(4));
export function plot(rule:Rule,x:TestInput){
  const g=axes(rule);
  const record=evaluateRow(x);
  const [fn,input,output]=rule==="g"?[orders.fg.inner,x,record.inner] as const:[orders.fg.outer,record.inner,record.result] as const;
  if(fn.name!==rule||fn.apply(input)!==output)throw new LayoutGap(rule,"Bind this point to the matching function call.");
  function point(t:number,y:number){
    const projected=projectGraphPoint(g,{x:t,y});
    return {x:shorten(27+projected.x),y:shorten(12+projected.y)};
  }
  const at=(t:number)=>point(t,fn.apply(t));
  const [a,b]=g.xDomain,start=at(a),end=at(b),mid=at((a+b)/2);
  // The two registered functions are affine and quadratic. For a quadratic
  // the midpoint determines the single Bezier control exactly in these axes.
  const control={x:shorten((start.x+end.x)/2),y:shorten(2*mid.y-(start.y+end.y)/2)};
  const pin=at(input),base=point(input,0),height=point(0,output);
  const curve=`M${start.x} ${start.y}Q${control.x} ${control.y} ${end.x} ${end.y}`;
  return {rule,g,input,output,point,curve,control,start,end,pin,base,height};
}
export function valueGraph(rule:Rule,x:TestInput){
  const {g,input,output,point,curve,pin,base,height}=plot(rule,x);
  const origin=point(0,0);
  // Only the anchors scale with the plot. Keep numbers in the document's
  // text layer so narrowing a column never scales the letters themselves.
  const width=292,tall=190;
  const labels:string[]=[];
  const ticks=(values:number[],horizontal:boolean)=>values.map(v=>{
    const xy=horizontal?point(v,0):point(0,v);
    const left=shorten(100*(horizontal?xy.x:22)/width);
    const top=shorten(100*(horizontal?176:xy.y)/tall);
    labels.push(`<span class="tick ${horizontal?"x":"y"}" style="left:${left}%;top:${top}%">${number(v)}</span>`);
    return horizontal?`<path d="M${xy.x} ${xy.y-3}v6"/>`:`<path d="M${xy.x-3} ${xy.y}h6"/>`;
  }).join("");
  const guide=`M${base.x} ${base.y}V${pin.y}H${height.x}`;
  return `<figure data-rule="${rule}">
    <figcaption>${rule}(${number(input)}) = ${number(output)}</figcaption>
    <div class="plot"><svg viewBox="0 0 ${width} ${tall}" role="img" aria-label="${g.label}. Input ${number(input)}, output ${number(output)}.">
      <g class="axes"><path d="M27 ${origin.y}h252M${origin.x} 12v146"/>
        ${ticks([-4,-2,0,2,4,6],true)}${ticks(rule==="g"?[-4,-2,2,4,6]:[10,20,30,40],false)}</g>
      <path class="curve" d="${curve}"/>
      <path class="guide" d="${guide}"/>
      <path class="follow" d="${guide}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
      <circle cx="${pin.x}" cy="${pin.y}" r="4.25" data-input="${input}" data-output="${output}"/>
    </svg><div aria-hidden="true">${labels.join("")}</div></div></figure>`;
}
