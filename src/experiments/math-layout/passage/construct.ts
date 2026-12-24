import {button,number} from "../night/dom.ts";
import {timeline} from "../night/timeline.ts";
import {splitMs} from "../lesson-time.ts";
import {buildSteps,comparison,type TestInput} from "./definition.ts";

export function construct(root:HTMLElement,x:TestInput){
  const host=root.querySelector<HTMLElement>(".construct")!;
  host.innerHTML=`<details><summary>Follow one row in four steps</summary>
    <div class="examples"></div><div class="clock"></div><p class="law" aria-live="polite"></p>
  </details>`;
  const details=host.querySelector("details")!;
  const rows=comparison(x);
  const cells=[...root.querySelectorAll("tbody tr")].map(tr=>[...tr.children]);
  const steps=rows.map(buildSteps),count=steps[0]!.length;
  const explain=host.querySelector<HTMLElement>(".law")!;
  let index=0,beat=0;
  const buttons=rows.map((r,k)=>button(host.querySelector(".examples")!,"x = "+number(r.x),()=>{
    player.pause();index=k;player.seek(0);paint();
  }));
  function paint(){
    for(const [k,row] of cells.entries()){
      row.forEach((cell,j)=>cell.toggleAttribute("data-here",details.open&&k===index&&j===beat));
      buttons[k]!.setAttribute("aria-pressed",String(k===index));
    }
    const sentence=steps[index]![beat]!;
    if(explain.textContent!==sentence)explain.textContent=sentence;
  }
  const player=timeline(host.querySelector(".clock")!,{id:"construct",label:"Work along this row",readQuery:false,
    stops:["Input","Add one","Apply f","Restrict"],durationMs:splitMs*(count-1),reading:t=>"Step "+(Math.round(t)+1)+" of "+count,
    paint:p=>{
      const next=Math.round(p*(count-1));
      if(beat!==next){beat=next;paint();}
    }});
  paint();
  details.ontoggle=()=>{player.pause();paint();};
  return {pause:player.pause,dispose(){player.dispose();buttons.forEach(b=>b.onclick=null);details.ontoggle=null;}};
}
