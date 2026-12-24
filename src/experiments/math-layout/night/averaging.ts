import {LayoutGap} from "../layout.ts";

export const counts=[1,10,100,10000] as const;
export const shared=1;
const individual=9;
export const contexts=[
  {label:"Sensors",common:"One calibration offset affects every sensor.",own:"sensor noise"},
  {label:"Repeated trials",common:"One reference reading is reused throughout the batch.",own:"trial noise"},
  {label:"Forecasts",common:"Every forecast misses the same shock with the same sensitivity.",own:"model-specific error"}
] as const;
export function variance(n:number){
  if(!Number.isInteger(n)||n<1||n>10000)
    throw new LayoutGap("average","Use a count from 1 to 10,000.");
  const independent=individual/n;
  return {n,shared,independent,total:shared+independent,fresh:(shared+individual)/n};
}

// The four points are equally spaced in lesson time. The final interval
// covers two decades. Sampling always returns a whole number of readings.
export function count(p:number){
  if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("count","Use a position from zero to one.");
  const t=3*p;
  return Math.round(10**(t<=2?t:2*t-2));
}

// One possible prefix of draws from a symmetric ±3 error. The displayed
// variance is computed from the model, never estimated from this prefix.
const prefix=[3,-3,3,3,-3,3,-3,-3,-3,3] as const;
export function batch(n:number,offset:1|-1){
  variance(n);
  if(offset!==1&&offset!==-1)throw new LayoutGap("shift","Choose one of the two sample offsets.");
  return prefix.slice(0,n).map((error,i)=>({id:i+1,error,offset,reading:error+offset}));
}
