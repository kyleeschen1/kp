import "katex/dist/katex.css";
import { LayoutGap } from "../layout.ts";
import { timeline } from "./timeline.ts";
import { labels,tableContent } from "./vacancy-model.ts";
import { vacancyPlayer } from "./vacancy-player.ts";
import "./vacant-row.css";

export function mount(root:HTMLElement){
  const mode=new URLSearchParams(location.search).get("only");
  if(mode && mode!=="kp" && mode!=="grid") throw new LayoutGap("only","Use kp, grid or omit the filter.");
  root.innerHTML=`<div class="vacancy">
    <div class="pairing"></div>
    <div class="scrub"></div>
    <details class="line"><summary>How the two layouts were measured</summary>
      <p>Both receive the same twelve prepared boxes of text and mathematical ink. Labels align left, numbers align right and formulas are centered. Rows share a baseline.</p>
      <p>KP places the boxes from their metrics. Grid places the same boxes at each distinct arrangement. We batch the first and last position reads with the two intermediate arrangements, then invert the last placement for playback.</p>
      <p id="traffic" class="note"></p>
      <p class="note">The count covers cell placement, excluding a shared container width and any layout the browser does internally. Preparation includes the last grid and the hypothetical insertion. Resize is a new preparation.</p>
    </details></div>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const cells=tableContent();
  const players=(["kp","grid"] as const).filter(v=>!mode||v===mode).map(engine=>{
    const panel=document.createElement("section");
    panel.className="panel";
    panel.innerHTML=`<div class="eyebrow">${engine==="kp"?"KP · box metrics":"CSS Grid · FLIP"}</div>
      <div class="width"></div>
      <div class="board" role="img" data-engine="${engine}" aria-label="The rows contain A, two, x. B, one hundred, a plus b over c. Longer row, seven, y squared. The inserted column contains p, q, r."></div>
      <p class="note"></p>`;
    at(".pairing").append(panel);
    return {panel,player:vacancyPlayer(panel.querySelector<HTMLElement>(".board")!,cells,engine)};
  });
  const sensor=at(".width");
  let width=0,alive=true;
  function resize(next:number){
    if(!alive || next<=0 || next===width)return false;
    width=next;
    const report=players.map(({panel,player})=>{
      const {reads,resets}=player.prepare(width);
      const name=player.engine==="kp"?"KP":"Grid";
      panel.querySelector("p")!.textContent="Placement reads per preparation   ·   "+(reads/resets);
      return name+"   ·   "+reads+" reads in "+resets+(resets===1?" preparation":" preparations");
    });
    at("#traffic").textContent=report.join(". ")+".";
    return true;
  }
  resize(sensor.getBoundingClientRect().width);
  const paint=(p:number)=>{for(const entry of players) entry.player.paint(p);};
  const player=timeline(at(".scrub"),{id:"vacancy",label:"Move the unequal cells",
    durationMs:6800,stops:labels,paint,
    reading:beat=>beat===0?"Three original columns.":beat<=1?"Insert p, q and r.":beat<=2?"Lift B and keep its space.":
      beat<=3?"Close the gap below B.":beat<=4?"Reopen before returning B.":"Turn rows into columns."});
  const observer=new ResizeObserver(entries=>{
    if (resize(entries[0]!.contentRect.width)) paint(player.position());
  });
  observer.observe(sensor);
  return {pause:player.pause,dispose(){
    alive=false;
    observer.disconnect();
    player.dispose();
    for(const entry of players) entry.player.dispose();
  }};
}
