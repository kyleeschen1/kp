import {number,type plot,type sample} from "./model.ts";

type Frame=ReturnType<typeof plot>;
type Reading=ReturnType<typeof sample>;
export function coordinates(g:Frame){
  const labels=g.labels.map(p=>`<text ${p.text==="0"?'class="zero"':""} x="${p.x}" y="${p.y}">${p.text}</text>`).join("");
  return `<path class="grid" d="${g.grid}"/><path class="axes" d="${g.axes}"/>
    <path class="arrows" d="${g.arrows}"/>
    <g class="ticks" font-size="${g.font}">${labels}</g>`;
}
export function geometry(g:Frame,r:Reading){
  const {x,height,slope}=r;
  const p=g.point(x,height),q=g.point(x,slope);
  const shift=(x:number,y:number)=>`translate(${x} ${y})`;
  // On the negative side, end before the tick numerals.
  const guides=(v:number)=>{
    const end=x<0?Math.max(g.o.x-32,p.x):g.o.x;
    const base=v>g.o.y?Math.min(g.o.y+31,v):g.o.y;
    return `M${end} ${v}H${p.x}V${base}`;
  };
  const tangent=shift(p.x,p.y)+" rotate("+(-Math.atan(slope)*180/Math.PI)+")";
  const text=`(${number(x)}, ${number(height)})`;
  // A label follows a semantic point. Keep long coordinates on the side
  // with available space and leave room for the horizontal axis.
  const space=text.length*(g.width<440?9:11)+18;
  const left=p.x>g.width-space||(x<0&&p.x>space);
  const outward=x>0?!left:left;
  const tx=p.x+(left?-1:1)*(outward?17:12);
  const ty=p.y-(outward&&Math.abs(x)<1.6?32:13);
  return {p,q,tangent,marker:shift(p.x,p.y),rate:shift(q.x,q.y),text,
    label:shift(tx,ty),anchor:left?"end":"start",vertical:guides(p.y),slopeGuide:guides(q.y)};
}
