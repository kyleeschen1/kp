import {orders} from "../course/composition.ts";
import {notationView} from "../course/notation-view.ts";
import {timeline} from "../night/timeline.ts";
import {distributionMs} from "../lesson-time.ts";
import {LayoutGap} from "../layout-values.ts";
import {context,enclosure} from "./enclosures.ts";
import {drawCall} from "./enclosure-paint.ts";
import "./enclose.css";

const options=[["print","Current print"],["close","Close curve"],["bounded","Close curve · smaller input"]] as const;
export function mount(root:HTMLElement){
  root.innerHTML=`<div class="panel controls">
    <label>Input <select id="argument">
      <option value="x">x</option><option value="nested">g(h(x))</option><option value="fraction">(x + 1) / 2</option>
    </select></label>
    <button type="button" id="admit">Admit</button><button type="button" id="release">Release</button>
  </div>
  <div class="variants">${options.map(([id,name])=>`<figure data-treatment="${id}"><figcaption>${name}</figcaption><div></div></figure>`).join("")}</div>
  <div class="clock"></div>
  <section class="line"><h2>Where does the 1 go?</h2>
    <p>Let <i>f</i> square its input and add the same input again. Start with <i>x</i> = 2.</p>
    <div class="pairing contrasts">
      <div><div class="formula"></div><p>Apply <i>f</i> to 2. Then add 1 to its result.</p></div>
      <div><div class="formula"></div><p>Add 1 first. Now <i>f</i> receives 3.</p></div>
    </div>
  </section>
  <section class="line"><div class="controls"><h2>What do the parentheses mean?</h2>
    <select aria-label="Declaration"><option value="application">f is a function</option><option value="product">f is a number</option>
      <option value="group">Grouping alone</option></select></div>
    <div id="same" class="formula"></div><p id="meaning"></p>
  </section>`;
  const input=root.querySelector<HTMLSelectElement>("#argument")!;
  const declaration=root.querySelector<HTMLSelectElement>("[aria-label=Declaration]")!;
  input.value=new URLSearchParams(location.search).get("input")??"x";
  const f=orders.fg.outer;
  root.querySelectorAll<HTMLElement>(".contrasts .formula").forEach((el,i)=>
    notationView(el,i?"f(x+1)="+f.apply(3):"f(x)+1="+(f.apply(2)+1)));
  function meaning(){
    const v=declaration.value;
    if(v!=="application"&&v!=="group"&&v!=="product")throw new LayoutGap("role","Choose a declaration.");
    const item=context(v),holder=root.querySelector<HTMLElement>("#same")!;
    holder.replaceChildren();notationView(holder,item.text);
    const prompt=v==="application"?"The function receives 2 and gives ":v==="product"?
      "If f is the number 4, adjacency means multiplication. Four times 2 gives ":"The grouping leaves x unchanged at ";
    root.querySelector("#meaning")!.textContent=prompt+item.value+".";
  }
  let timer:ReturnType<typeof timeline>|undefined,at=1;
  function setup(){
    timer?.dispose();
    const a=input.value;
    if(a!=="x"&&a!=="nested"&&a!=="fraction")throw new LayoutGap("call","Choose a prepared input.");
    const name=input.selectedOptions[0]!.text;
    const paints=Array.from(root.querySelectorAll<HTMLElement>(".variants figure > div"),(host,i)=>{
      host.replaceChildren();
      return drawCall(host,enclosure(a,options[i]![0]),name);
    });
    timer=timeline(root.querySelector(".clock")!,{
      id:"function.reception",initial:at,readQuery:!timer,label:"Receive the input",durationMs:distributionMs,
      stops:["Input","Function call"],reading:p=>p<.4?"Place the input":p<.7?"Close around it":"Read the function call",
      paint:p=>{at=p;for(const paint of paints)paint(p);}
    });
    for(const [selector,action] of [["#admit",".play"],["#release",".reverse"]] as const)
      root.querySelector<HTMLButtonElement>(selector)!.onclick=()=>{
        timer?.pause();
        timer?.seek(selector==="#admit"?0:1);
        root.querySelector<HTMLButtonElement>(action)!.click();
      };
  }
  setup();meaning();
  input.onchange=setup;declaration.onchange=meaning;
  return {pause:()=>timer?.pause(),dispose:()=>timer?.dispose()};
}
