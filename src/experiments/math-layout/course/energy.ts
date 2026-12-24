import { constant, divide, multiply, power, type MathExpression } from "../../../math/expression.ts";
import { createKpScalarParameter,createKpScalarExpression } from "../../../math/typed-semantic-math.ts";

const parameter=(name:string)=>createKpScalarParameter({id:"spring."+name,name});
export const quantities={k:parameter("k"),x:parameter("x"),m:parameter("m"),v:parameter("v")};
export const energyTerms={
  elastic:{id:"spring.elastic",label:"Energy stored in the spring",factor:quantities.k,squared:quantities.x,
    condition:"Use a linear spring with positive stiffness. Measure displacement from equilibrium."},
  kinetic:{id:"spring.kinetic",label:"Energy of the moving mass",factor:quantities.m,squared:quantities.v,
    condition:"Use positive mass and the velocity in the track frame."}
} as const;
export type Energy=keyof typeof energyTerms;
export function energyExpression(factor:MathExpression,squared:MathExpression){
  return divide(multiply(factor,power(squared,2)),constant(2));
}
function direct(name:Energy){
  const {id,factor,squared}=energyTerms[name];
  return createKpScalarExpression({id,expression:energyExpression(factor.expression,squared.expression)});
}
export const storedEnergy={elastic:direct("elastic"),kinetic:direct("kinetic")};
