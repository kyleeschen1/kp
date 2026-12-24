import { LayoutGap } from "../layout-values.ts";
import { checkedSpring,energy,instant,inWindow,natural,type Spring } from "./orbit.ts";
import { sampleTraces } from "./spring-run.ts";

export function validRatio(zeta:number){
  if(!Number.isFinite(zeta)||zeta<0||zeta>2.5)
    throw new LayoutGap("zeta","The damping ratio must be between 0 and 2.5.");
  return zeta;
}

// Solve both fundamental responses. Factoring the slow exponential
// keeps the overdamped case finite and expm1 preserves the limit
// when the two real characteristic roots are almost equal.
export function basis(omega:number,zeta:number,t:number) {
  const alpha=zeta*omega;
  if(zeta===1){
    const c=Math.exp(-alpha*t);
    return {c,s:t*c};
  }
  const rate=omega*Math.sqrt(Math.abs((zeta-1)*(zeta+1)));
  if(zeta<1){
    const decay=Math.exp(-alpha*t);
    return {c:decay*Math.cos(rate*t),s:decay*Math.sin(rate*t)/rate};
  }
  const slow=Math.exp(-(omega**2)*t/(alpha+rate));
  const gap=Math.expm1(-2*rate*t);
  return {c:slow*(1+gap/2),s:-slow*gap/(2*rate)};
}

export function response(omega:number,zeta:number,t:number,x0:number,v0:number){
  const {c,s}=basis(omega,zeta,t),a=omega*zeta;
  return {x:x0*c+(v0+a*x0)*s,v:v0*c-(a*v0+omega*omega*x0)*s};
}
export function damped(input:Spring,ratio:number) {
  const s=checkedSpring(input),zeta=validRatio(ratio);
  const naturalValues=natural(s);
  const {omega}=naturalValues;
  const damping=2*s.massKg*omega*zeta;
  const initial=energy(s,s.startM,s.speedMPerS);
  const regime=zeta===0?"Undamped":zeta<1?"Underdamped":zeta===1?"Critically damped":"Overdamped";
  const at=(t:number)=>{
    const {x,v}=response(omega,zeta,inWindow(t),s.startM,s.speedMPerS);
    return instant(s,t,x,v,-damping*v);
  };
  return {s,...naturalValues,zeta,damping,initial,regime,at};
}

export function prepareDamped(s:Spring,zeta:number) {
  const law=damped(s,zeta);
  const {points,peak}=sampleTraces(law.at);
  const scale={x:Math.max(.5,law.amplitude),v:Math.max(.5,law.omega*law.amplitude),a:Math.max(1,peak("a")*1.02)};
  return {...law,points,scale};
}
