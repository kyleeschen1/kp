import { LayoutGap } from "../layout-values.ts";

// SI at the model boundary. A value copied from a differently labelled
// teacher control must be converted explicitly before it enters the law.
export const controls = {
  massKg:      { label:"Mass", unit:"kg", min:.5, max:3, step:.25, initial:1 },
  rateNPerM:   { label:"Stiffness", unit:"N/m", min:2, max:16, step:.5, initial:4 },
  startM:      { label:"Initial position", unit:"m", min:-.5, max:.5, step:.05, initial:.3 },
  speedMPerS:  { label:"Initial velocity", unit:"m/s", min:-.8, max:.8, step:.05, initial:0 }
} as const;
export type Setting = keyof typeof controls;
export const keys:readonly Setting[]=["massKg","rateNPerM","startM","speedMPerS"];
export type Spring = Readonly<Record<Setting,number>>;
export type Measurement = { [K in Setting]:{
  key:K; value:number; unit:typeof controls[K]["unit"]
}}[Setting];

export const horizon = 8;
export const standard:Spring = Object.freeze({
  massKg:controls.massKg.initial, rateNPerM:controls.rateNPerM.initial,
  startM:controls.startM.initial, speedMPerS:controls.speedMPerS.initial
});

export function validSetting(key:Setting,value:number,unit:string=controls[key].unit) {
  const {min,max,label,unit:expected}=controls[key];
  if(unit!==expected||!Number.isFinite(value)||value<min||value>max)
    throw new LayoutGap(key,`${label} must be between ${min} and ${max} ${expected}.`);
  return value;
}

export function setMeasurement(s:Spring,m:Measurement):Spring {
  return Object.freeze({...s,[m.key]:validSetting(m.key,m.value,m.unit)});
}

export function checkedSpring(input:Spring):Spring {
  const snapshot={...input};
  for(const key of keys)validSetting(key,snapshot[key]);
  return Object.freeze(snapshot);
}

export function inWindow(t:number){
  if(!Number.isFinite(t)||t<0||t>horizon)
    throw new LayoutGap("time","Choose a time from 0 through 8 seconds.");
  return t;
}

export function natural(s:Spring) {
  const omega=Math.sqrt(s.rateNPerM/s.massKg);
  const period=2*Math.PI/omega;
  return {omega,period,amplitude:Math.hypot(s.startM,s.speedMPerS/omega)};
}

export function energy(s:Spring,x:number,v:number) {
  const elastic=.5*s.rateNPerM*x*x;
  const kinetic=.5*s.massKg*v*v;
  return {elastic,kinetic,total:elastic+kinetic};
}

export function instant(s:Spring,t:number,x:number,v:number,drag=0,drive=0,coupling=0){
  const restoring=-s.rateNPerM*x;
  const force=restoring+drag+drive+coupling;
  const a=force/s.massKg;
  const stored=energy(s,x,v);
  if (![x,v,a,stored.total].every(Number.isFinite))throw new LayoutGap("state","Motion exceeded the model range.");
  return {t,x,v,a,drag,drive,coupling,restoring,force,...stored};
}
export type Instant = ReturnType<typeof instant>;

export function free(input:Spring) {
  const s=checkedSpring(input);
  const {omega,period,amplitude}=natural(s);
  const initial=energy(s,s.startM,s.speedMPerS);
  function at(time:number){
    // Initial velocity fixes the sine coefficient. A phase recovered
    // from arccos alone would lose the sign of the initial motion.
    const t=inWindow(time), p=omega*t, cos=Math.cos(p), sin=Math.sin(p);
    return instant(s,t,s.startM*cos+s.speedMPerS/omega*sin,s.speedMPerS*cos-omega*s.startM*sin);
  }
  return {s,omega,period,amplitude,initial,at};
}
