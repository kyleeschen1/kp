import { LayoutGap } from "../layout-values.ts";
import { type Spring, instant, inWindow } from "./orbit.ts";
import { damped, response } from "./damped.ts";
import { sampleTraces } from "./spring-run.ts";

// Real and imaginary parts of the integral of exp((-a + i*b)u + i*phase).
// The exact zero-frequency limit is t. Compute the small real difference
// with expm1 and a half angle so detuning never subtracts two large orbits.
function weightedWave(a:number,b:number,phase:number,t:number){
  const cs=Math.cos(phase), sn=Math.sin(phase);
  if(Math.hypot(a,b)*t<1e-12)return {cos:t*cs,sin:t*sn};
  const decay=Math.exp(-a*t);
  const r=Math.expm1(-a*t)-2*decay*Math.sin(b*t/2)**2, i=decay*Math.sin(b*t);
  const norm=a*a+b*b;
  const real=(i*b-r*a)/norm, imag=(-a*i-b*r)/norm;
  return {cos:cs*real-sn*imag,sin:sn*real+cs*imag};
}

export function forced(input:Spring,zeta:number,ratio:number,strength:number){
  if(!Number.isFinite(ratio)||ratio<.25||ratio>2)
    throw new LayoutGap("ratio","Use a drive between one quarter and twice the natural frequency.");
  if(!Number.isFinite(strength)||strength<0||strength>2)
    throw new LayoutGap("strength","Use a drive amplitude from 0 to 2 N.");
  const law=damped(input,zeta);
  const {omega,s,damping}=law;
  const frequency=ratio*omega,alpha=omega*zeta, push=strength/s.massKg;
  const gap=(omega-frequency)*(omega+frequency), quadrature=2*alpha*frequency;
  const gain=Math.hypot(gap,quadrature);
  const resonant=strength>0 && zeta===0 && ratio===1;
  const scale=strength===0||resonant ? 0 : push/gain;
  const c=gain===0?0:scale*(gap/gain), d=gain===0?0:scale*(quadrature/gain);
  function particular(t:number) {
    if(resonant){
      const x=push*t*Math.sin(omega*t)/(2*omega);
      const v=push*(Math.sin(omega*t)/omega+t*Math.cos(omega*t))/2;
      return {x,v};
    }
    return {x:c*Math.cos(frequency*t)+d*Math.sin(frequency*t),
      v:frequency*(d*Math.cos(frequency*t)-c*Math.sin(frequency*t))};
  }
  function at(t:number){
    const start=law.at(inWindow(t));
    const drive=strength*Math.cos(frequency*t);
    if(!strength||!t)return instant(s,t,start.x,start.v,-damping*start.v,drive);
    if(zeta<.5){
      const rate=omega*Math.sqrt(1-zeta*zeta);
      const lo=weightedWave(alpha,rate-frequency,frequency*t,t);
      const hi=weightedWave(alpha,rate+frequency,-frequency*t,t);
      const addition=push*(lo.sin+hi.sin)/(2*rate);
      const v=start.v+push*(lo.cos+hi.cos)/2-alpha*addition;
      return instant(s,t,start.x+addition,v,-damping*v,drive);
    }
    const offset=response(omega,zeta,t,s.startM-c,s.speedMPerS-frequency*d);
    const mode=particular(t);
    const v=offset.v+mode.v;
    return instant(s,t,offset.x+mode.x,v,-damping*v,drive);
  }
  return {...law,at,ratio,strength,frequency,resonant,particular,periodicAmplitude:resonant?null:scale};
}

export function prepareDriven(s:Spring,zeta:number,ratio:number,strength:number) {
  const law=forced(s,zeta,ratio,strength);
  const {points,peak}=sampleTraces(law.at);
  const scale={x:Math.max(.5,peak("x")*1.02),v:Math.max(.5,peak("v")*1.02),a:Math.max(1,peak("a")*1.02)};
  const parts=points.map(f=>{
    const wave=law.particular(f.t).x;
    return {t:f.t,wave,complement:f.x-wave};
  });
  return {...law,points,scale,parts};
}
