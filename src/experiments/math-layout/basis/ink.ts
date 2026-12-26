import {attention,basis,hinge,unit,type pose,type Target} from "./model.ts";

type Scene=ReturnType<typeof pose>;
const transform=(node:Element,s:string)=>node.setAttribute("transform",s);
function bindPlane(root:Element){
  const sheet=root.querySelector(".hinge")!;
  const grid=root.querySelector(".grid")!;
  const axes=root.querySelector(".axes-group")!;
  const labels=Array.from(root.querySelectorAll(".upright"));
  const first=root.querySelector('[data-entity="plot.first"]')!;
  const second=root.querySelector('[data-entity="plot.second"]')!;
  function draw(frame:Scene["frame"],a:number,b:number){
    const d=frame.degrees;
    transform(grid,"rotate("+(-d)+")");
    transform(axes,"rotate("+(-d)+")");
    labels.forEach((text,i)=>transform(text,"rotate("+(d+i*90)+")"));
    // The second displacement starts at the end of the first. In its
    // local quarter-turned frame that translation lies on the y axis.
    transform(first,"scale("+frame.first*a+" 1)");
    transform(second,"translate(0 "+frame.first*unit+") scale("+frame.second*b+" 1)");
    first.setAttribute("opacity",String(a));
    second.setAttribute("opacity",String(b));
  }
  function tilt(amount:number,opacity:number){
    transform(sheet,"matrix("+hinge(amount).join(" ")+")");
    sheet.setAttribute("opacity",String(opacity));
  }
  return {draw,tilt};
}
function bindNumbers(root:Element){
  const slots=Array.from(root.querySelectorAll(".digit use"));
  const signs=Array.from(root.querySelectorAll(".sign"));
  let prior="";
  return ({degrees,first,second}:Scene["frame"])=>{
    const values=[first,second].map(n=>Number(n.toFixed(2)));
    const digits=String(Math.round(degrees)).padStart(2,"0")+
      values.map(n=>Math.abs(n).toFixed(2).replace(".","")).join("");
    slots.forEach((node,i)=>{
      if(digits[i]!==prior[i])transform(node,"translate(0 "+(-20*Number(digits[i]))+")");
    });
    slots[0]!.setAttribute("opacity",digits[0]==="0"?"0":"1");
    signs.forEach((node,i)=>node.toggleAttribute("data-negative",values[i]!<0));
    root.setAttribute("aria-label",Math.round(degrees)+" degrees. Coordinates "+values.join(", "));
    prior=digits;
  };
}
export function bindInk(figure:HTMLElement){
  const A=bindPlane(figure.querySelector("#A")!);
  const B=bindPlane(figure.querySelector("#B")!);
  const numbers=bindNumbers(figure.querySelector(".meter")!);
  const choices=Array.from(figure.querySelectorAll<HTMLButtonElement>("[data-frame]"));
  const highlights=attention.transmissions.map(link=>{
    const name=link.correspondenceId;
    const marks=figure.querySelectorAll(`[data-value="${name}"],[data-entity="${link.receiveMemberId}"]`);
    const picks=document.querySelectorAll(`button[data-pick="${name}"]`);
    return {name,marks,picks};
  });
  let active:Target|undefined,locked:Target|undefined;
  function highlight(target:Target|undefined,selected:Target|undefined){
    if(active===target&&locked===selected)return;
    active=target;
    locked=selected;
    figure.toggleAttribute("data-legs",target==="first"||target==="second");
    for(const {name,marks,picks} of highlights){
      marks.forEach(node=>{
        node.toggleAttribute("data-lit",target===name);
        node.toggleAttribute("data-quiet",!!target&&name!==target);
      });
      picks.forEach(node=>{
        node.setAttribute("aria-pressed",String(selected===name));
        node.toggleAttribute("data-lit",target===name);
      });
    }
  }
  function planes(weight:number,split:boolean,depth:boolean,dim:boolean){
    const loss=dim ? .74 : .33;
    A.tilt(depth&&!split?weight:0,split?1:1-weight*loss);
    B.tilt(depth&&!split?1-weight:0,split?1:1-(1-weight)*loss);
    choices.forEach((button,i)=>{
      const away=i===0?weight:1-weight;
      button.style.transform="scale("+(1-(depth&&!split ? .1*away : 0))+")";
      button.setAttribute("aria-pressed",String(!split&&away<.5));
    });
    figure.dataset["front"]=weight<.5?"A":"B";
    figure.toggleAttribute("data-split",split);
  }
  const original=basis(0);
  function draw({step,frame,first,second}:Scene){
    const entering=figure.dataset["step"]!==step;
    if(step==="rotate"&&!entering){B.draw(frame,1,1);numbers(frame);return;}
    figure.dataset["step"]=step;
    figure.removeAttribute("data-split");
    if(step!=="rotate")A.draw(original,first,second);
    if(step==="rotate"||step==="compare"||step==="matrix")B.draw(frame,1,1);
    A.tilt(0,step==="rotate" ? .2 : 1);
    B.tilt(0,1);
    figure.dataset["front"]=step==="rotate"||step==="matrix"?"B":"A";
    if(step==="rotate")numbers(frame);
  }
  return {draw,highlight,planes};
}
