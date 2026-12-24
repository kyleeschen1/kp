import {add,compileGradient,constant,multiply,power,variable} from "../../../math/expression.ts";
import {LayoutGap} from "../layout.ts";

type Column=readonly number[];
export const cases=[
  {id:"constant",x:[1,1],y:[1,3]},
  {id:"axis",x:[1,0],y:[1,3]},
  {id:"trend",x:[1,2,3],y:[2,0,4]}
] as const;
export const routes=[
  {id:"arithmetic",title:"Arithmetic",need:"Averages, differences and squares",later:"Probability and vectors"},
  {id:"calculus",title:"Calculus",need:"Differentiate a square and sum terms",later:"Statistical inference"},
  {id:"geometry",title:"Geometry",need:"Dot products and the span of a vector",later:"Differentiation"},
  {id:"statistics",title:"Statistics",need:"A linear mean model and conditional averages",later:"Uncertainty estimates"}
] as const;

const dot=(x:Column,y:Column)=>x.reduce((s,v,i)=>s+v*y[i]!,0);
const sum=(x:Column)=>x.reduce((a,b)=>a+b,0);

// Keep all zero tests exact. The small integral cohort keeps even the
// unnormalized residuals and their inner products within safe integers.
export function project(x:Column,y:Column){
  if(!x.length||x.length!==y.length||x.length>8||
      [...x,...y].some(v=>!Number.isSafeInteger(v)||Math.abs(v)>100))
    throw new LayoutGap("column","Use matching columns of one to eight small integers.");
  const d=dot(x,x),n=dot(x,y);
  if(!d)throw new LayoutGap("column","The multiplier is undetermined for an all-zero column.");
  const fitted=x.map(v=>v*n);
  const residual=y.map((v,i)=>v*d-fitted[i]!);
  const total=sum(residual);
  const guaranteed=x.every(v=>v===x[0]);
  const b=variable("b");
  const loss=add(...y.map((v,i)=>power(add(constant(v),multiply(constant(-x[i]!),b)),2)));
  const derivative=compileGradient(loss,["b"])[0]!;
  return {x,y,d,n,fitted,residual,total,orthogonality:dot(x,residual),guaranteed,
    derivative:(beta:number)=>derivative({b:beta}),
    conclusion:guaranteed?"Guaranteed":total===0?"Coincidence":"Fails here"};
}

function gcd(a:number,b:number):number{return b?gcd(b,a%b):a;}
export function ratio(a:number,d:number){
  if(!Number.isSafeInteger(a)||!Number.isSafeInteger(d)||d<=0)
    throw new LayoutGap("ratio","Expected an integer numerator and positive integer denominator.");
  const k=gcd(Math.abs(a),d);
  return (a<0?"−":"")+Math.abs(a)/k+(k===d?"":"/"+(d/k));
}
export function vector(a:Column,d=1){
  return "["+a.map(v=>ratio(v,d)).join(", ")+"]";
}

const transferRef="complementary-columns.1";
export function prompt(){
  return {ref:transferRef,first:[1,0,1],second:[0,1,0],y:[4,7,0],
    text:"There is no separate intercept column. Must the residuals of an ordinary least-squares fit sum to zero for every response? Explain your answer. Then find the residuals for the given response."};
}
export function solution(ref:string){
  const {first,second,y}=prompt();
  if(ref!==transferRef||dot(first,second)!==0)
    throw new LayoutGap("transfer","This solution belongs to the two orthogonal columns in the original question.");
  // Independent projection is valid here because these two columns are orthogonal.
  const u=project(first,y),v=project(second,y);
  const fitted=u.fitted.map((a,i)=>a/u.d+v.fitted[i]!/v.d);
  const residual=y.map((a,i)=>a-fitted[i]!);
  return {constant:first.map((a,i)=>a+second[i]!),fitted,residual,
    dotProducts:[dot(first,residual),dot(second,residual)],
    duplicate:[[u.n/u.d,v.n/v.d,0],[0,v.n/v.d,u.n/u.d]]};
}
