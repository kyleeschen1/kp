import {differentiate,sin,variable,type MathExpression} from "../../../math/expression.ts";
import {LayoutGap} from "../layout-values.ts";

function name(node:MathExpression){
  const core=node.kind==="negate"?node.value:node;
  if ((core.kind!=="sin"&&core.kind!=="cos")||core.value.kind!=="variable"||core.value.name!=="x")
    throw new LayoutGap("cycle","Expected a signed sine or cosine of x.");
  return (node.kind==="negate"?"−":"")+core.kind+" x";
}
function derivatives(){
  let expression=sin(variable("x"));
  const rows=[];
  for(let order=0;order<4;order++){
    rows.push({id:"sin.derivative."+order,order,expression,label:name(expression)});
    expression=differentiate(expression,"x");
  }
  if (name(expression)!==rows[0]!.label || new Set(rows.map(row=>row.label)).size!==4)
    throw new LayoutGap("cycle","The four successive derivatives have not closed a four-step cycle.");
  return rows;
}
export const series=derivatives();
export function derivative(order:number){
  if(!Number.isSafeInteger(order)||order<0)
    throw new LayoutGap("order","Choose a whole number of differentiations, starting at zero.");
  return {row:series[order%4]!,turns:Math.floor(order/4),order};
}
export const questions=[17,62,35,104] as const;
export function checkOrder(order:number,answer:number){
  if(!Number.isInteger(answer)||!series[answer])throw new LayoutGap("answer","Select a row.");
  const {turns,row}=derivative(order);
  return {match:answer===row.order,why:order+" = 4 × "+turns+" + "+row.order+
    ". After "+turns+" full turns, row "+row.order+" gives "+row.label+"."};
}

const ease=(p:number)=>{const t=Math.min(Math.max(p,0),1);return t*t*(3-2*t);};
export function cyclePlan(narrow:boolean){
  const {width,height,x,y,dx,dy}=narrow?{width:360,height:570,x:180,y:405,dx:120,dy:126}:
    {width:700,height:330,x:474,y:165,dx:151,dy:126};
  const ring=[[x,y-dy],[x+dx,y],[x,y+dy],[x-dx,y]] as const;
  const tracks=series.map(({order})=>{
    const [toX,toY]=ring[order]!;
    return {x:narrow?194:137,y:narrow?34+order*60:45+order*80,toX,toY,
      delay:(narrow?[.51,.32,.16,0]:[0,.11,.03,.38])[order]!};
  });
  return {width,height,x,y,dx,dy,tracks,
    sample(progress:number){
      if(!Number.isFinite(progress)||progress<0||progress>1)throw new LayoutGap("cycle","Choose a position from zero to one.");
      const fold=1-Math.abs(1-2*progress);
      return tracks.map(({x,y,toX,toY,delay})=>{
        // Release the nearest rows first in the stacked view. Reverse
        // the same paths for an exact return to the reserved places.
        const u=(fold-delay)/(narrow?.49:.62);
        const t=ease(u);
        const down=narrow?t:ease((u-.2)/.8);
        return {x:x+(toX-x)*t,y:y+(toY-y)*down};
      });
    }};
}
