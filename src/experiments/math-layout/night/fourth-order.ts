import {add,compileExpression,compileGradient,constant,multiply,power} from "../../../math/expression.ts";
import {
  createKpScalarExpression,createKpScalarParameter,defineKpTypedFunction,
  deriveKpHessian,evaluateKpTypedMatrix
} from "../../../math/typed-semantic-math.ts";

export const coefficients=[1,0,-1] as const;
export type Sign=typeof coefficients[number];
export type Axis="x"|"y";
const x=createKpScalarParameter({id:"quartic.x",name:"x"});
const y=createKpScalarParameter({id:"quartic.y",name:"y"});
const origin={x:0,y:0};
const unsignedZero=(v:number)=>v===0?0:v;

export function quartic(a:Sign){
  const id="quartic."+a;
  const source=defineKpTypedFunction({
    id,name:"f",parameters:[x,y] as const,
    output:createKpScalarExpression({id:id+".output",expression:
      add(power(x.expression,2),multiply(constant(a),power(y.expression,4)))})
  });
  const hessian=deriveKpHessian({id:id+".hessian",source});
  const matrix=evaluateKpTypedMatrix(hessian.matrix,origin).map(row=>row.map(unsignedZero));
  const gradient=compileGradient(source.output.expression,["x","y"]).map(d=>unsignedZero(d(origin)));
  const evaluate=compileExpression(source.output.expression);
  function section(axis:Axis,t:number){
    const point=axis==="x"?{x:t,y:0}:{x:0,y:t};
    return {...point,z:unsignedZero(evaluate(point))};
  }
  const verdict=a===1?"Strict minimum":a===0?"Non-strict minimum":"Saddle";
  return {a,source,hessian,matrix,gradient,section,evaluate,verdict};
}
export type Quartic=ReturnType<typeof quartic>;

export function sample<T>(f:(u:number)=>T){
  return Array.from({length:161},(_,i)=>f(i/80-1));
}
type Point={x:number;y:number};
type Level={height:number;points:readonly Point[]};

// Solving for y below level zero avoids imaginary x and joins across gaps.
export function contours(a:Sign):Level[]{
  const paths:Level[]=[];
  for(const height of [0,1/16,1/4,9/16]){
    if(a===1){
      const points=height===0?[origin]:sample(u=>{
        const t=u*Math.PI;
        const y=Math.pow(height,.25)*Math.sin(t);
        return {x:Math.sign(Math.cos(t))*Math.sqrt(Math.max(0,height-y**4)),y};
      });
      paths.push({height,points});
    }else if(a===0){
      paths.push({height,points:sample(y=>({x:Math.sqrt(height),y}))});
      if(height) paths.push({height,points:sample(y=>({x:-Math.sqrt(height),y}))});
    }else{
      for(const side of [-1,1]){
        paths.push({height,points:sample(y=>({x:side*Math.sqrt(height+y**4),y}))});
        if(height) paths.push({height:-height,points:sample(x=>({x,y:side*Math.pow(height+x*x,.25)}))});
      }
    }
  }
  return paths;
}
