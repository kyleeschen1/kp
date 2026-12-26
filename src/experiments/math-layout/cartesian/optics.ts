import {settings, type Settings} from "./studies.ts";

export const palettes={
  Paper:{paper:"#faf7ef",ink:"#28211f",muted:"#554b45",accent:"#892d42",series:"#305677",rule:"#cfc5b8"},
  Graphite:{paper:"#232120",ink:"#ece7de",muted:"#bdb5ae",accent:"#efa085",series:"#b0bce4",rule:"#514d49"},
  Plum:{paper:"#241d29",ink:"#f3e7da",muted:"#c0afc4",accent:"#eaa585",series:"#c7b6ee",rule:"#514053"},
  Carbon:{paper:"#f5f5f2",ink:"#1f2020",muted:"#515252",accent:"#1f2020",series:"#494949",rule:"#c5c6c4"},
  Midnight:{paper:"#101522",ink:"#e4e8f1",muted:"#8996ad",accent:"#f2c995",series:"#94caff",rule:"#343d51"}
};
export type Palette=keyof typeof palettes;
export const names=Object.keys(palettes).filter((k):k is Palette=>Object.hasOwn(palettes,k));
export function paletteName(value:string|null):Palette{
  return names.find(n=>n===value)??"Paper";
}
export const light=(theme:Palette)=>theme==="Paper"||theme==="Carbon";
export function initialSettings(theme:Palette,params=new URLSearchParams()){
  const base=settings(new URLSearchParams());
  if(light(theme))Object.assign(base,{pen:1.4,major:20,minor:9,axes:48,point:4,prose:.65,math:.55});
  return settings(params,base);
}
export function opticalWeight(c:Settings){
  const ratio=c.weight/100;
  // A grade changes the outline without changing advances. Keep a useful
  // response even near the thin end of the dark editions.
  const grade=(v:number)=>Math.max(0,v+(ratio-1)*.8);
  return {pen:c.pen*ratio,prose:grade(c.prose),math:grade(c.math),point:c.point*Math.sqrt(ratio)};
}
export function treatmentCss(){
  return names.map(name=>{
    const colors=Object.entries(palettes[name]).map(([id,value])=>`--${id}:${value}`).join(";");
    const c=initialSettings(name);
    return `html:root[data-manuscript="${name}"]{color-scheme:${light(name)?"light":"dark"};${colors};
      --ink-grade:${c.prose}px;--math-grade:${c.math}px;--pen:${c.pen}px;--axis-ink:${c.axes}%;
      --major:${c.major}%;--minor:${c.minor}%;background-color:var(--paper);color:var(--ink)}`;
  }).join("\n");
}
