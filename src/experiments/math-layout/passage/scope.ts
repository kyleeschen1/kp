import {part,row,type Proof} from "../course/proof-tracks.ts";
import {pieceTracks} from "../course/piece-tracks.ts";
import {retainedInk} from "../course/piece-ink.ts";
import {orders} from "../course/composition.ts";
import {button} from "../night/dom.ts";
import {distributionMs} from "../lesson-time.ts";
import {written} from "./page.ts";
import type {Visits} from "./visits.ts";

export function scopeReading(x=2){
  const {inner:v,result}=orders.fg.at(x);
  const literal=(n:number)=>n<0?"("+String(n)+")":String(n);
  const base=row("(",String(x),"+1",")");
  const square=v**2,other=x**2+1;
  const proof:Proof={id:"square-a-value",attention:["left","right"],steps:[
    {name:"Square",notation:{base:part("left",literal(v)),sup:part("exponent","2")},
      reading:v+" squared",explain:"The exponent is two."},
    {name:"Multiply",notation:row(part("left",literal(v)),part("multiply","×"),part("right",literal(v))),
      reading:v+" times "+v,explain:"Use the same value for both factors."}
  ],moves:[{ms:distributionMs,collect:{exponent:"multiply"},split:{multiply:"exponent"},copy:{right:"left"}}]};
  // The two still sides coexist. Give each its own occurrence, even though
  // the moving proof follows the left factor from one state to the next.
  const identity=row({base:literal(v),sup:"2"},"=",literal(v),"×",literal(v),"=",String(square));
  return {x,v,square,result,other,proof,identity,
    full:row({base,sup:"2"},"=",String(square)),short:row({base:literal(x),sup:"2"},"+1=",String(other))};
}

export function explainScope(stack:Visits,trigger:HTMLElement,deep=false,motion=true,x=2){
  const item=scopeReading(x);
  function power(open:HTMLElement){
    stack.enter("power","What does the 2 mean?","Back to the parentheses",open,body=>{
      const {v,identity}=item;
      body.innerHTML=`<p>Squaring a number means multiplying it by itself. Here the entire base has the value ${v}.</p>
        <div class="statement">${written(identity)}</div>
        <p>There are two factors. Each is ${v}.</p>`;
    });
  }
  stack.enter("scope","Where does the square stop?","Back to the example",trigger,body=>{
    body.innerHTML=`<p>Try ${item.x} for <i>x</i>. The parentheses put the addition inside the base. Add first, then square ${item.v}.</p>
      <div class="statement">${written(item.full)}</div>
      <p>Leave the addition outside the base and only ${item.x} gets squared. Now the addition comes last.</p>
      <div class="statement">${written(item.short)}</div>
      ${item.square===item.other?"<p>At zero these values happen to agree. Try 2 to see the difference.</p>":""}`;
    if(motion){
      const {proof}=item;
      const figure=document.createElement("div");
      figure.className="substep";
      const move=retainedInk(figure,pieceTracks(proof),proof.attention,"reason/");
      const slider=document.createElement("input");
      slider.type="range";slider.max="1000";slider.value="0";
      slider.setAttribute("aria-label","Expand the square into two factors");
      const project=()=>{
        move(slider.valueAsNumber/1000);
        slider.setAttribute("aria-valuetext",slider.value==="0"?proof.steps[0]!.reading:
          slider.value==="1000"?proof.steps[1]!.reading:"Separating the two factors");
      };
      slider.oninput=project;
      project();
      const label=document.createElement("label");
      label.append("Expand the square",slider);
      body.append(figure,label);
    }
    const next=button(body,"What does the 2 mean?",()=>power(next));
    if(deep)queueMicrotask(()=>{if(next.isConnected)power(next);});
  });
}
