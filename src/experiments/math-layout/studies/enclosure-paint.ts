import {paintMark} from "../face/paint.ts";
import {svg} from "../night/dom.ts";
import {reception,receive,type Call,type Leaf} from "./enclosures.ts";

function draw(host:SVGElement,plan:Call|Leaf){
  if(plan.kind==="leaf"){
    for(const mark of plan.box.marks)paintMark(host,mark);
    return;
  }
  const body=svg(host,"g",{"data-zone":"argument"});
  draw(body,plan.body);
  const head=svg(host,"g",{"data-zone":"function"});
  draw(head,plan.head);
  const sides=plan.sides.map((side,i)=>{
    const role=reception.branches[0]!.enclosureEntityRoles[i]!;
    const g=svg(host,"g",{"data-zone":role.entityId});
    if(side.kind==="print"){
      const box=svg(g,"g",{transform:`translate(${side.x} 0)`});
      for(const m of side.box.marks)paintMark(box,m);
    }else{
      const fromLeft=role.side==="leading";
      svg(g,"path",{fill:"currentColor",d:side.path,
        transform:`translate(${side.x+(fromLeft?0:side.width)} ${side.y}) scale(${fromLeft?1:-1} 1)`});
    }
    return {g,side,role};
  });
  const paint=(t:number)=>{
    const {material,syntax,sides:alpha,offset,scale}=receive(t);
    const k=1+(plan.scale-1)*material;
    const x=plan.offset*material+(1-material)*(plan.width-plan.body.width)/2;
    body.setAttribute("transform",`translate(${x} 0) scale(${k})`);
    head.setAttribute("opacity",String(syntax));
    for(const {g,side,role} of sides){
      const dx=(role.side==="leading"?-1:1)*side.height*offset;
      const cx=side.x+side.width/2,cy=side.y+side.height/2;
      g.setAttribute("opacity",String(alpha));
      g.setAttribute("transform",`translate(${cx+dx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})`);
      if(role.side==="leading")head.setAttribute("transform",`translate(${dx} 0)`);
    }
  }
  paint(1);
  return paint;
}
export function drawCall(host:HTMLElement,call:Call,input:string){
  const height=call.bounds.bottom-call.bounds.top;
  const buffer=.28*height;
  const view=svg(host,"svg",{role:"img",
    viewBox:`${-buffer} ${call.bounds.top-.12} ${call.width+buffer*2} ${height+.24}`});
  view.style.width=(call.width+buffer*2)+"em";
  const paint=draw(view,call)!;
  return (p:number)=>{
    const {sides,syntax}=receive(p);
    view.setAttribute("aria-label",syntax===1?"f applied to "+input:sides?"Enclosing "+input:"Input "+input);
    paint(p);
  };
}
