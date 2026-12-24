import {type Piece,ink,extent} from "../face/box.ts";
import {LayoutGap} from "../layout-values.ts";

export type Release={rule:string;carry:readonly string[]};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const ease=(x:number)=>x<=0?0:x>=1?1:x*x*(3-2*x);
function inverse(y:number){
  let lo=0,hi=1;
  for(let i=0;i<48;i++){
    const mid=(lo+hi)/2;
    if(ease(mid)<y)lo=mid;
    else hi=mid;
  }
  return hi;
}

// The available gap is the larger of two clearances. Before the group is
// outside the rule it must remain above it. The rule need not shorten.
export function prepareRelease(from:readonly Piece[],to:readonly Piece[],spec:Release){
  const moving=(m:Piece)=>m.roles.some(r=>spec.carry.includes(r));
  function edge(list:readonly Piece[]){
    const rules=list.filter(m=>m.roles[0]===spec.rule&&m.kind==="rule"&&m.symbol==="fraction bar");
    const group=list.filter(moving);
    if(!spec.carry.length||rules.length!==1||moving(rules[0]!)||
      spec.carry.some(role=>!group.some(m=>m.roles.includes(role))))
      throw new LayoutGap(spec.rule,"Choose one rule and its complete departing group.");
    const bar=ink(rules[0]!),body=extent(group);
    return {bar,body,vertical:bar.top-body.bottom,horizontal:body.left-bar.right};
  }
  const start=edge(from),end=edge(to);
  if(!(start.vertical>0&&end.horizontal>0)||Math.abs(start.bar.top-end.bar.top)>1e-8)
    throw new LayoutGap(spec.rule,"The group must leave above the rule and arrive clear of its right edge.");
  const target=new Map(to.map(m=>[m.occurrence,m]));
  if(target.size!==to.length||from.length!==to.length||new Set(from.map(m=>m.occurrence)).size!==from.length)
    throw new LayoutGap(spec.rule,"This transfer needs one destination for each source mark.");
  const pairs=from.map(a=>{
    const b=target.get(a.occurrence);
    if(!b||a.kind!==b.kind||a.symbol!==b.symbol||moving(a)!==moving(b)||a.assembly||b.assembly)
      throw new LayoutGap(a.occurrence,"Provide a binding for this ink or a joined assembly transfer.");
    return {a,b,carried:moving(a),first:ink(a),last:ink(b)};
  });
  const dx=end.horizontal-start.horizontal,dy=Math.abs(end.body.bottom-start.body.bottom);
  const margin=Math.min(start.vertical,end.horizontal,(start.bar.bottom-start.bar.top)*2);
  const reserve=.035,arrive=.96;
  const reflow=reserve+(arrive-reserve)*Math.min(.72,Math.max(.35,
    Math.sqrt(Math.abs(dx))/(Math.sqrt(Math.abs(dx))+Math.sqrt(dy)||1)));
  const clear=dx<=0?0:inverse((margin-start.horizontal)/dx);
  const descend=reserve+(reflow-reserve)*clear;
  function sample(p:number,control:"safe"|"simultaneous"|"fixed"="safe"){
    if(!(p>=0&&p<=1))throw new LayoutGap("release","Stay within this move.");
    const h=control==="safe"?ease((p-reserve)/(reflow-reserve)):ease(p/(control==="fixed"?.6:1));
    const v=control==="safe"?ease((p-descend)/(arrive-descend)):control==="fixed"?ease((p-.4)/.6):ease(p);
    const marks=pairs.map(({a,b,carried,first,last})=>{
      // Keep the carried group rigid during reservation. A change of
      // optical form takes place only inside the already clear space.
      const k=carried?v:h;
      const left=carried?mix(start.body.left,end.body.left,h)+mix(first.left-start.body.left,last.left-end.body.left,v):
        mix(first.left,last.left,h);
      const top=mix(first.top,last.top,v);
      const width=mix(first.right-first.left,last.right-last.left,k);
      const height=mix(first.bottom-first.top,last.bottom-last.top,v);
      const mark=k<.5?a:b;
      const sx=mark.kind==="rule"?width:width/(mark.glyph.right-mark.glyph.left);
      const sy=mark.kind==="rule"?height/mark.height:height/(mark.glyph.rise+mark.glyph.depth);
      const x=left-(mark.kind==="rule"?0:sx*mark.glyph.left);
      const y=top+(mark.kind==="rule"?height/2:sy*mark.glyph.rise);
      return {key:mark.occurrence,part:mark.occurrence.split("::")[0]!,x,y,sx,sy,opacity:1,mark,
        carried,left,top,right:left+width,bottom:top+height};
    });
    const bar=marks.find(m=>m.part===spec.rule&&m.mark.kind==="rule")!;
    const group=marks.filter(m=>m.carried);
    const vertical=bar.top-Math.max(...group.map(m=>m.bottom));
    const horizontal=Math.min(...group.map(m=>m.left))-bar.right;
    const phase=p<=reserve?"Reserved":p<descend?"Making room":p<arrive?"Moving the group":"Released";
    return {marks,bar,vertical,horizontal,gap:Math.max(vertical,horizontal),phase,h,v};
  }
  return {sample,start,end,margin,descend,reflow};
}
