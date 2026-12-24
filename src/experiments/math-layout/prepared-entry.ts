import "./night/night.css";
import { slotPanel } from "./night/slot-panel.ts";
import { playSlot } from "./slot-player.ts";
import { LayoutGap } from "./layout-values.ts";

const root=document.querySelector<HTMLElement>("#study")!;
const params=new URLSearchParams(location.search);
const outlet=root.querySelector<HTMLElement>("#sample")!;
const alternate=root.querySelector<HTMLAnchorElement>("#alternate")!;
const rebuild=root.querySelector<HTMLButtonElement>("#rebuild")!;
const dynamic=params.get("mode")==="relayout";
let handle:ReturnType<typeof playSlot>|undefined;
let retired=false,preparations=0,display=true;

async function start(){
  const raw=params.get("at");
  if(raw!==null&&(!/^\d{1,4}$/.test(raw)||Number(raw)>1000))
    throw new LayoutGap("at","Use a position from 0 to 1000.");
  if(params.has("mode")&&!dynamic)throw new LayoutGap("mode","Choose relayout or omit the mode.");
  const load=performance.now();
  const build=dynamic?(await import("./slot-motion.ts")).slotPlan:undefined;
  const saved=dynamic?undefined:(await import("virtual:kp-prepared-slot")).default;
  if(retired)return;
  root.dataset["importMs"]=String(performance.now()-load);
  root.querySelector("#mode")!.textContent=dynamic?"Layout in the browser":"Prepared before playback";
  root.querySelector("#explanation")!.textContent=dynamic?
    "Changing style recalculates the three endpoints. The player keeps your position.":
    "The file contains each mark, its identity and its destinations. The player computes each frame from your position.";
  alternate.href=dynamic?"prepared.html":"prepared.html?mode=relayout";
  alternate.textContent=dynamic?"Try prepared data →":"Try interactive relayout →";
  function mount(){
    const p=handle?.position()??Number(raw??0)/1000;
    handle?.dispose();
    const start=performance.now();
    const plan=build?build(display):saved;
    if(!plan)throw new LayoutGap("plan","The prepared fraction is missing.");
    if(build)preparations++;
    const setup=performance.now();
    const panel=slotPanel();
    panel.querySelector(".motion-ink")!.setAttribute("aria-label",
      "y equals a times the sum b plus c over d plus one, plus z. The new numerator is ab plus ac. Require d different from minus one.");
    handle=playSlot(panel,plan,p);
    outlet.replaceChildren(panel);
    root.dataset["mountMs"]=String(performance.now()-setup);
    root.dataset["layoutMs"]=String(setup-start);
    root.dataset["preparations"]=String(preparations);
    root.querySelector("#counts")!.textContent=(display?"Display":"Text")+" style   ·   "+
      plan.tracks.length+" retained marks   ·   "+preparations+
      (preparations===1?" equation layout computed here":" equation layouts computed here")+
      "   ·   KaTeX fonts";
    rebuild.textContent=display?"Use text style":"Use display style";
  }
  if(build){
    rebuild.hidden=false;
    rebuild.onclick=()=>{display=!display;mount();};
  }
  mount();
  await document.fonts.ready;
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)handle?.pause();});
window.addEventListener("pagehide",e=>{
  if(e.persisted)return handle?.pause();
  retired=true;
  rebuild.onclick=null;
  handle?.dispose();
  handle=undefined;
  outlet.replaceChildren();
});
start().catch((reason:unknown)=>{
  root.setAttribute("role","alert");
  root.textContent=reason instanceof LayoutGap?reason.path+" · "+reason.message:"Could not open the fraction. "+String(reason);
}).finally(()=>root.setAttribute("aria-busy","false"));
