import { svg } from "../night/dom.ts";
import type { Pair } from "../night/inverse-example.ts";
import { pair,type MatrixScene } from "./matrix-action.ts";

type Reading=ReturnType<MatrixScene["sample"]>;
const add=(a:Pair,b:Pair):Pair=>[a[0]+b[0],a[1]+b[1]];
const mul=(a:Pair,t:number):Pair=>[t*a[0],t*a[1]];

export function plane(host:HTMLElement,scene:MatrixScene){
  host.replaceChildren();
  const plot=svg(host,"svg",{viewBox:"0 0 440 380",role:"img"});
  const {input,forward:{output}}=scene;
  const full=Math.max(3,Math.abs(input[1]),Math.abs(output[1]));
  const size=Math.min(46,320/(full+(Math.min(input[1],output[1])<0?3:2)),
    384/(Math.max(3,Math.abs(output[0]),Math.abs(input[0]))+3));
  const x0=166,y0=scene.inverse?238:Math.min(297,38+full*size);
  const x=(v:number)=>x0+v*size,y=(v:number)=>y0-v*size;
  const pos=(v:Pair)=>x(v[0])+" "+y(v[1]);
  const start="M"+pos([0,0]);
  const mesh=svg(plot,"path",{class:"mesh"});
  svg(plot,"path",{d:`M12 ${y0}H420 M${x0} 12V364`,class:"axes"});
  for(let j=-10;j<=10;j++){
    if(j===0)continue;
    if(x(j)>14&&x(j)<415)svg(plot,"path",{d:`M${x(j)} ${y0-3}v6`,class:"axes"});
    if(y(j)>18&&y(j)<360)svg(plot,"path",{d:`M${x0-3} ${y(j)}h6`,class:"axes"});
  }
  svg(plot,"text",{x:421,y:y0+6},"x");svg(plot,"text",{x:x0+8,y:19},"y");
  const cell=svg(plot,"path",{class:"unit"});
  const original=svg(plot,"path",{class:"original"});
  const guide=svg(plot,"path",{class:"projection"});
  const arrow=(name:string)=>{
    const path=svg(plot,"path",{class:name});
    return (v:Pair,lit:boolean)=>{
      const d=Math.hypot(v[0],v[1]),length=Math.min(d/2,9/size);
      const tip:Pair=d?[v[0]/d,v[1]/d]:[0,0];
      const back=add(v,mul(tip,-length)),side:Pair=[tip[1]*.5*length,-tip[0]*.5*length];
      path.setAttribute("d",start+"L"+pos(v)+"M"+pos(add(back,side))+"L"+pos(v)+"L"+pos(add(back,mul(side,-1))));
      path.classList.toggle("lit",lit);
    };
  };
  const first=arrow("unit-one"),second=arrow("unit-two"),result=arrow("image");
  const target=svg(plot,"circle",{class:"tip",r:4.5});
  const component=svg(plot,"circle",{class:"component",r:5});
  const undo=arrow("undo-unit");
  const witness=svg(plot,"circle",{class:"witness",r:6});
  return (frame:Reading)=>{
    const {e1,e2,vector:v,focus}=frame;
    const lines=[];
    for(const [u,w] of [[e1,e2],[e2,e1]] as const)for(let i=-6;i<=6;i++){
      const m=mul(u,i);
      lines.push("M"+pos(add(m,mul(w,-7)))+"L"+pos(add(m,mul(w,7))));
    }
    mesh.setAttribute("d",lines.join(""));
    cell.setAttribute("d",start+"L"+pos(e1)+"L"+pos(add(e1,e2))+"L"+pos(e2)+"Z");
    original.setAttribute("d",start+"L"+pos(input));
    const row=focus==="row0"||focus==="row1";
    const end=frame.giving.output;
    const tick:Pair=!row?frame.destination:focus==="row0"?[end[0],0]:[0,end[1]];
    guide.setAttribute("d",row?"M"+pos(end)+"L"+pos(tick):"");
    component.setAttribute("cx",String(x(tick[0])));component.setAttribute("cy",String(y(tick[1])));
    result(v,false);
    first(e1,focus==="column0"&&!frame.returning);second(e2,focus==="column1"&&!frame.returning);
    undo(frame.returning&&!row?frame.selectedBasis:[0,0],true);
    target.setAttribute("cx",String(x(v[0])));target.setAttribute("cy",String(y(v[1])));
    target.classList.toggle("lit",row&&v[0]===end[0]&&v[1]===end[1]);
    if(frame.other){
      witness.setAttribute("cx",String(x(frame.other[0])));witness.setAttribute("cy",String(y(frame.other[1])));
    }
    witness.setAttribute("visibility",frame.other&&frame.last>0?"visible":"hidden");
    plot.setAttribute("aria-label","Vector at "+pair(v)+". Original unit directions now at "+pair(e1)+" and "+pair(e2)+".");
  };
}
