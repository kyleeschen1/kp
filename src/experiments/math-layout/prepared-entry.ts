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
  if(params.get("mode")==="independent"){
    const repeated=params.get("example")==="repeated";
    if(params.has("example")&&!repeated)throw new LayoutGap("example","Use repeated or omit the example.");
    const {loadControl,mountControl}=await import("./prepared-mono.ts");
    const formula=await loadControl(repeated);
    if(retired)return;
    handle=mountControl(outlet,formula,Number(raw??0)/1000);
    root.dataset["preparations"]="0";
    root.querySelector("#mode")!.textContent="Prepared with KP New Computer Modern Mono";
    root.querySelector("#explanation")!.textContent=(repeated?"Here f is a scalar factor. ":"")+
      "The moving fraction uses measured letters from one local font. The two static readings use your browser’s MathML.";
    root.querySelector("#counts")!.textContent="Display style   ·   "+formula.plan.tracks.length+
      " retained marks   ·   No equation layout computed by the player";
    alternate.href="prepared.html?mode=independent"+(repeated?"":"&example=repeated")+"&at="+(raw??0);
    alternate.textContent=repeated?"Try the original example →":"Try identical products →";
    return;
  }
  if(params.has("mode")&&!dynamic)throw new LayoutGap("mode","Choose independent, relayout or omit the mode.");
  await import("katex/dist/katex.css");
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
  const control=document.createElement("a");
  control.href="prepared.html?mode=independent&at=910";
  control.textContent="Try the independent font →";
  alternate.after(control);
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
