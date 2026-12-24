import "katex/dist/katex.css";
import {draw,slotInk} from "../slot-player.ts";
import {letter,paragraphFrame,phrase,plan} from "./paragraph-frame.ts";
import {factorTopics} from "./factor-address.ts";
import {button} from "./dom.ts";
import {timeline} from "./timeline.ts";
import "./prose.css";

const topics=factorTopics(plan);
const em=(value:number)=>value+"em";

function passage(host:HTMLElement,reserve:boolean,pick:(label:string)=>void){
  const card=document.createElement("article");
  card.className="panel "+(reserve?"reserve":"settle");
  const title=reserve?"Hold the largest space":"Resize at rest";
  card.innerHTML=`<h3>${title}</h3><div class="column">
    <p class="intro">Watch how <span class="phrase"><i></i><span class="fit"></span></span>
    <span class="neighbor">stays</span> visible as the numerator leaves the fraction and comes back.</p>
    <div class="formula"></div>
    <p class="after">The denominator stays the same. This expression requires d to differ from −1.</p>
  </div>`;
  host.append(card);
  const at=(s:string)=>card.querySelector<HTMLElement>(s)!;
  const inline=at(".fit"),display=at(".formula");
  const visible=document.createElement("span");
  const content=draw(phrase);
  content.style.verticalAlign="0";
  content.querySelector("text")!.setAttribute("fill","var(--accent)");
  visible.className="window";
  visible.append(content);
  inline.style.height=em(phrase.rise+phrase.depth);
  inline.style.verticalAlign=em(-phrase.depth);
  inline.append(visible);
  const words=document.createElement("span");
  words.className="alt";
  inline.append(words);
  const a=button(inline,"",()=>pick(title+" · Inline a from the original product."));
  a.setAttribute("aria-label","Identify the inline a");
  a.dataset["occurrence"]=topics.source.id;
  a.style.width=em(letter.width);
  const ink=slotInk(plan);
  display.style.width=em(plan.box.width);
  display.append(ink.svg);
  const description=document.createElement("span");
  description.className="alt";
  display.append(description);
  const picks=topics.available(paragraphFrame(0).poses).map(track=>{
    const b:HTMLButtonElement=button(display,"",()=>pick(title+" · "+b.getAttribute("aria-label")+"."));
    b.dataset["choice"]=track.role;
    return b;
  });
  return (state:ReturnType<typeof paragraphFrame>,available:ReturnType<typeof topics.available>)=>{
    const size=state.fit(reserve);
    visible.style.width=em(state.visible);
    inline.style.width=em(size.width);
    const reading=state.visible===phrase.width?"a times the sum of b and c":"a";
    if(words.textContent!==reading)words.textContent=reading;
    display.style.height=em(size.rise+size.depth);
    ink.paint(state.poses);
    const alt=state.progress===1?"y equals the sum of ab and ac over d plus one, plus z.":
      "y equals a times the sum of b and c over d plus one, plus z.";
    if(description.textContent!==alt)description.textContent=alt;
    available.forEach((choice,i)=>{
      const node=picks[i]!;
      node.hidden=!choice.visible;
      const pose=state.poses[choice.index]!;
      node.dataset["occurrence"]=choice.occurrence;
      node.setAttribute("aria-label","Fraction · "+choice.button);
      node.style.left=em(pose.x+letter.width/2);
      node.style.bottom=em(size.depth-pose.y+(letter.rise-letter.depth)/2);
    });
  };
}

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="prose">
    <div class="controls" id="measure"><span class="note">Reading width</span></div>
    <div class="pairing"></div>
    <div id="scrub"></div>
    <p class="picked note" role="status">Select a highlighted letter to check which one is under the pointer.</p>
    <p class="note">Both pages reveal the original numerator beside its factor. The first keeps the blank space.
      The second makes room just before the ink moves and releases it once it settles.</p>
  </section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const host=at(".pairing"),selected=at(".picked");
  function pick(label:string){player.pause();selected.textContent="Last selection · "+label;}
  const panels=[true,false].map(mode=>passage(host,mode,pick));
  const widths=[false,true].map(narrow=>button(at("#measure"),narrow?"Narrow":"Full",()=>resize(narrow)));
  function resize(narrow:boolean){
    host.classList.toggle("narrow",narrow);
    widths.forEach((b,i)=>b.setAttribute("aria-pressed",String((i===1)===narrow)));
  }
  resize(false);
  const player=timeline(at("#scrub"),{id:"prose",label:"Compare paragraph layout",durationMs:7600,
    stops:["Start","Lift","Release","Return","Split"],reading:b=>b<1?"Watch the word “stays”.":
      b<2?"The numerator is above the fraction.":b<3?"Follow the line below the fraction.":"Find the two copies of a.",
    paint(p){
      const state=paragraphFrame(p);
      const choices=topics.available(state.poses);
      for(const show of panels)show(state,choices);
    }});
  return {pause:player.pause,dispose(){player.dispose();root.replaceChildren();}};
}
