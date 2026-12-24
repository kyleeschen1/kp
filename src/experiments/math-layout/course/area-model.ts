import { LayoutGap } from "../layout-values.ts";

export const height=(t:number)=>Math.hypot(1,t-1);
const primitive=(v:number)=>(v*Math.hypot(1,v)+Math.asinh(v))/2;
export const area=(x:number)=>primitive(x-1)-primitive(-1);

// Durations in claim units in the existing FTC tutorial. The reader
// starts with the area settled and stops at the derivative identity.
export const areaDurations=[2,3,4,3].map(n=>n*760);
export const areaStops=["Area","Strip","Average","Narrow","Limit"];
export function strip(b:number,p:number,side:1|-1=1){
  if(!Number.isFinite(b+p)||b<.75||b>3.25||p<0||p>1||!(side===1||side===-1))
    throw new LayoutGap("strip","Choose b between 0.75 and 3.25, a valid time and one side.");
  const beat=4*p;
  const ease=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v);
  const h=side*.7*ease(beat)*(1-.9*ease(beat-2)-.1*ease(beat-3));
  const width=beat===4?0:h, other=b+width;
  const base=area(b), delta=area(other)-base, limit=height(b);
  // The average is undefined for zero width. Near zero the primitive
  // subtraction loses significant digits. A midpoint error is O(h²).
  const average=!width?null:Math.abs(width)<1e-5?height(b+width/2):delta/width;
  return {b,p,width,other,base,delta,average,limit,showMean:beat>=1.5 && beat<4};
}
