import {coordinates,turn} from "./model.ts";
import {LayoutGap} from "../layout-values.ts";

// Keep the digit paths and plotted point local to each occurrence.
export function numberInk(numbers:HTMLElement,template:HTMLTemplateElement){
  const digits=Array.from(template.content.querySelectorAll("path"),p=>p.getAttribute("d")!);
  const slots=[...turn(0).entries.map(v=>v.id),"abscissa","ordinate"].map(id=>{
    const marks=Array.from(numbers.querySelectorAll(`[data-value="${id}"]`));
    const sign=marks.length===6?marks.shift():undefined;
    if(marks.length!==5||digits.length!==10)throw new LayoutGap(id,"Expected four digits and a decimal point.");
    return {marks,sign,last:""};
  });
  // The equation is typeset once. No DOM geometry or TeX parsing occurs
  // as the angle changes, including when the sign rounds to zero.
  return function displayNumbers({entries,point}:ReturnType<typeof turn>){
    const values=[...entries.map(v=>v.value),point.x,point.y];
    slots.forEach((slot,i)=>{
      const {marks,sign,last}=slot;
      const value=values[i]!;
      const text=Math.abs(value).toFixed(3);
      if(sign)sign.setAttribute("visibility",value<0&&text!=="0.000"?"visible":"hidden");
      marks.forEach((mark,j)=>{
        if(j!==1&&last[j]!==text[j])mark.setAttribute("d",digits[Number(text[j])]!);
      });
      slot.last=text;
    });
    const [a,b,c,d,x,y]=values.map(v=>Number(v.toFixed(3)));
    numbers.setAttribute("aria-label",`Rounded matrix with rows ${a}, ${b} and ${c}, ${d} times (1, 0) gives (${x}, ${y}).`);
  }
}

export function circleInk(circle:SVGSVGElement,arcRadius=94){
  const point=circle.querySelector("[id$=point]")!,radius=circle.querySelector("[id$=radius]")!;
  const guides=circle.querySelector("[id$=guides]")!,arc=circle.querySelector("[id$=arc]")!;
  return (state:ReturnType<typeof turn>,text:ReturnType<typeof coordinates>)=>{
    const x=94*state.point.x,y=-94*state.point.y;
    point.setAttribute("cx",String(x));
    point.setAttribute("cy",String(y));
    radius.setAttribute("d",`M0 0L${x} ${y}`);
    guides.setAttribute("d",`M${x} 0V${y}H0`);
    arc.setAttribute("d",`M${arcRadius} 0A${arcRadius} ${arcRadius} 0 0 0 ${arcRadius*state.point.x} ${-arcRadius*state.point.y}`);
    circle.setAttribute("aria-label",`Unit circle at ${text.degrees}, point (${text.x}, ${text.y})`);
  };
}
