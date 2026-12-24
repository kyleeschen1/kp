import data from "../../../assets/fonts/kp-equation/kp-equation-metrics.generated.json" with {type:"json"};
import {measure,face} from "../face/math-face.ts";
import {commands} from "../face/outline-commands.ts";
import {outline} from "../face/outlines.ts";
import {LayoutGap} from "../layout-values.ts";

const alternates:Readonly<Record<string,readonly string[]>>=data.script;
export function families(){
  return [data.variables,data.roman].flatMap((set,i)=>Object.entries(set).map(([char,key])=>{
    const ids=[key,...(alternates[key]??[])];
    const matches=ids.length===3&&new Set(ids.map(k=>commands(k).map(s=>s.op).join(""))).size===1;
    const mapped=i===0&&(char==="x"||char==="o")||i===1&&char==="2";
    return {char,ids,matches,mapped,role:i?"Upright":"Variable",key};
  }));
}

// Count disconnected ink and enclosed white areas separately. Ink is
// eight-connected, the background four-connected. This is a diagnostic
// of one rasterization, not a judgment about what a person can read.
export function topology(bits:Uint8Array,w:number,h:number){
  if(w*h!==bits.length||w<1||h<1||!Number.isInteger(w)||!Number.isInteger(h))
    throw new LayoutGap("bitmap","Choose a valid raster.");
  const seen=new Uint8Array(bits.length);
  let bodies=0,holes=0;
  for(let i=0;i<bits.length;i++){
    if(seen[i])continue;
    const color=bits[i]!,stack=[i];seen[i]=1;
    let outside=false;
    while(stack.length){
      const k=stack.pop()!;
      const x=k%w,y=Math.floor(k/w);
      if(x===0||x===w-1||y===0||y===h-1)outside=true;
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
        if(!color&&a&&b||x+a<0||x+a>=w||y+b<0||y+b>=h)continue;
        const j=k+a+b*w;
        if(!seen[j]&&bits[j]===color){stack.push(j);seen[j]=1;}
      }
    }
    if(color)bodies++;
    else if(!outside)holes++;
  }
  return {bodies,holes};
}

export function raster(canvas:HTMLCanvasElement,id:string,em:number){
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    if(!ctx)throw new LayoutGap("canvas","No canvas for the type audit.");
    const g=measure(id,id);
    const w=Math.ceil((g.right-g.left)*em)+5,h=Math.ceil((g.rise+g.depth)*em)+5;
    canvas.width=w;canvas.height=h;
    ctx.setTransform(em/face.units,0,0,-em/face.units,2-g.left*em,2+g.rise*em);
    ctx.fill(new Path2D(outline(id,id)));
    const px=ctx.getImageData(0,0,w,h).data;
    return topology(Uint8Array.from({length:w*h},(_,i)=>Number(px[4*i+3]!>=128)),w,h);
}
export function audit(){
  const canvas=document.createElement("canvas");
  const results=families().map(f=>{
    const drawing=f.ids.at(-1)!;
    const large=raster(canvas,drawing,96);
    const changes=[9,13.5,18,27].map(size=>{
      const small=raster(canvas,drawing,size),flags=[];
      if(small.bodies!==large.bodies)flags.push("pieces "+large.bodies+" → "+small.bodies);
      if(small.holes!==large.holes)flags.push("openings "+large.holes+" → "+small.holes);
      return flags.join(", ");
    });
    const g=measure(drawing,f.key);
    return {...f,changes,drawing,advance:g.width*.5};
  });
  return {results,flagged:[0,1,2,3].map(i=>results.filter(f=>!!f.changes[i]).length)};
}
