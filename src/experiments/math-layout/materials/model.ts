import {palette} from "../parabola/source.ts";

export const fields=[
  {id:"a",name:"Charcoal",color:"#191A1C"},
  {id:"b",name:"Graphite",color:palette.paper}
] as const;
export type Field=typeof fields[number];

// Opaque, composited sRGB samples from the reference. Hold the three
// measured washes fixed on both grounds to isolate simultaneous contrast.
// The remaining washes are trial values, local to this comparison.
export const pigments={
  sage:["#93B29A","#2A2F2E"],
  steel:["#8DAFC4","#292F35"],
  clay:["#C58F85","#3A3030"],
  ochre:[palette.focus,"#353128"],
  mauve:["#AC94B5","#312D36"],
  rose:["#BA8E98","#352C32"],
  parchment:[palette.ink,"#343435"]
} as const;
const names=Object.keys(pigments).filter((name):name is keyof typeof pigments=>Object.hasOwn(pigments,name));
export const states=["rest","focus","recede"] as const;
export const effects=["glow","shadow","perspective"] as const;
export const columns=["both","charcoal","graphite"] as const;
export function selection(params:URLSearchParams){
  return {
    ink:names.find(value=>value===params.get("ink")),
    state:states.find(value=>value===params.get("state"))??"rest",
    field:columns.find(value=>value===params.get("field"))??"both",
    effects:effects.filter(name=>params.get(name)==="1")
  };
}

export const area={u:382,v:243,du:112,dv:97};
export function regions(){
  const {u,v,du,dv}=area;
  const x=165,y=172;
  return [
    {id:"base",label:"uv",x,y:y+dv,w:u,h:v,size:60},
    {id:"strip-v",label:"uΔv",x,y,w:u,h:dv,size:40},
    {id:"strip-u",label:"vΔu",x:x+u,y:y+dv,w:du,h:v,size:38},
    {id:"corner",label:"ΔuΔv",x:x+u,y,w:du,h:dv,size:28}
  ] as const;
}
