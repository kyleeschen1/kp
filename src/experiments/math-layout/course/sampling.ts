import { LayoutGap } from "../layout-values.ts";
import { exp,frac,part,row,sub } from "./catalog.ts";
import type { Reference } from "./reference.ts";

const sd=(label:string)=>part("spread",sub("s",label));
const count=(label:string)=>sub("n",label);
export const designs:Reference={id:"design",columns:["Sampling units","Standard error","Working assumptions"],
  rows:[
    {id:"one",name:"One-sample t",cells:["One sample against a fixed mean",{math:frac(sd("B"),{root:count("B")})},
      "Independent normal observations. Population spread unknown."],
      claim:"Compare the mean of B with a specified value. The specified value brings no sampling variation.",
      trap:["A mean estimated from a second small sample is a fixed benchmark.","Both samples vary from one draw to the next. A one-sample test ignores the uncertainty in that second mean."],
      recall:{column:1,role:"spread",prompt:"Which sample supplies the standard deviation?"}},
    {id:"paired",name:"Paired t",cells:["Independent matched pairs",{math:frac(sd("D"),{root:count("D")})},
      "The within-pair differences D = B − A are independent and normal."],
      claim:"Each independent unit supplies a difference. A paired t statistic is a one-sample statistic on those differences.",
      trap:["Equal group sizes make data paired.","A pair needs a meaningful link such as two readings on the same part. The order of unrelated observations supplies no such link."],
      recall:{column:1,role:"spread",prompt:"Which measurements supply the sample standard deviation for a paired t statistic?"}},
    {id:"welch",name:"Welch t",cells:["Two independent samples",{math:{root:row(
      frac(exp(sub("s","A")),count("A")),"+",part("second",frac(exp(sub("s","B")),count("B"))))}},
      "Independent groups and normal observations within each. Variances may differ. The t reference is approximate."],
      claim:"Combine the two estimated variances of the sample means. Neither order nor matching enters this calculation.",
      trap:["Both populations have to share a variance for Welch’s statistic.","Welch uses separate variance estimates. Equal variances are an assumption of the pooled two-sample t model."],
      recall:{column:1,role:"second",prompt:"Which contribution comes from the B mean?"}}
  ]};

export const sampleA=[8,11,10,14,17],sampleB=[10,12,14,15,19];
const benchmark=12;
function describe(values:readonly number[]){
  if(values.length<2||!values.every(Number.isFinite))throw new LayoutGap("sample","Use two or more finite observations.");
  const n=values.length,mean=values.reduce((a,b)=>a+b,0)/n;
  const variance=values.reduce((s,v)=>s+(v-mean)**2,0)/(n-1);
  return {n,mean,contribution:variance/n};
}
export function contrast(id:string,A:readonly number[],B:readonly number[]){
  const b=describe(B);
  const summary=(difference:number,variance:number,df:number,details:string,units:readonly number[])=>{
    if(!Number.isFinite(difference)||!(variance>0&&Number.isFinite(variance)&&Number.isFinite(df)))
      throw new LayoutGap("spread","A finite positive standard error is required.");
    const se=Math.sqrt(variance);
    return {difference,se,df,t:difference/se,details,units};
  };
  if(id==="one")
    return summary(b.mean-benchmark,b.contribution,b.n-1,"Compare the B mean with the fixed benchmark 12.",B);
  if(id==="paired"){
    if(A.length!==B.length)throw new LayoutGap("pairs","Match each A to one B.");
    const units=B.map((v,i)=>v-A[i]!);
    const d=describe(units);
    return summary(d.mean,d.contribution,d.n-1,"Use the differences B − A. Each column is one pair.",units);
  }
  if(id!=="welch")throw new LayoutGap("design","Choose a listed sampling design.");
  const a=describe(A),v=a.contribution+b.contribution;
  const df=v*v/(a.contribution**2/(a.n-1)+b.contribution**2/(b.n-1));
  return summary(b.mean-a.mean,v,df,"Compare the B mean with the A mean, allowing each to vary independently.",[a.mean,b.mean]);
}
