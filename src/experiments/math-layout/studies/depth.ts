import {notationView} from "../course/notation-view.ts";
import {ink} from "../face/box.ts";
import {drawBox} from "../face/paint.ts";
import {distributionMs} from "../lesson-time.ts";
import {button,svg} from "../night/dom.ts";
import {timeline} from "../night/timeline.ts";
import {depthPlan,depthPose,paintRole,type Example,type Separation} from "./depth-model.ts";
import "./depth.css";

const labels={
  outside:["Square the sum","Add first. For 2 and 3 the sum is 5, so its square is 25."],
  inside:["Sum the squares","Square first. For 2 and 3 the squares are 4 and 9, so their sum is 13."],
  root:["A square inside a quotient","Take a + b positive. At x = 2, a = 1 and b = 3 the square is 9, the quotient is 9/4 and the root is 3/2."]
} as const;
const choices=[
  ["base","Power base","The exponent takes the whole parenthesized sum as its base."],
  ["roof","Root","The radical encloses the entire quotient."],
  ["division","Quotient","The bar keeps a sum below a square."],
  ["numerator","Numerator","The whole square goes above the bar, including its exponent."],
  ["denominator","Denominator","Add a and b first. Divide by their sum."],
  ["argument","Inner sum","This sum sits inside the parentheses, inside the square and inside the root."]
] as const;

function drawing(host:HTMLElement,id:Example,pick:(id:Example,role:string)=>void){
  const plan=depthPlan(id);
  const panel=document.createElement("section");
  host.append(panel);
  panel.className="sample";
  panel.dataset["example"]=id;
  panel.innerHTML=`<h3></h3><div class="flat-copy"></div><div class="camera" aria-hidden="true"></div><p></p>`;
  const choose=button(panel.querySelector("h3")!,labels[id][0],()=>pick(id,"base"));
  panel.querySelector("p")!.textContent=labels[id][1];
  const flat=notationView(panel.querySelector(".flat-copy")!,plan.formula);
  const camera=panel.querySelector<HTMLElement>(".camera")!;
  const width=id==="root"?10:8.5,height=id==="root"?9:7;
  camera.style.width=width+"em";camera.style.height=height+"em";
  const wire=svg(camera,"svg",{class:"edges",viewBox:`${-width/2} ${-height/2} ${width} ${height}`});
  const lines=plan.joins.map(([from,to])=>svg(wire,"line",{"data-from":from,"data-to":to}));
  const anchors=depthPose(plan,0,0,"flat").edges;
  const levels=plan.layers.map(layer=>{
    const node=document.createElement("div");
    node.className="depth-layer";
    node.dataset["plane"]=layer.id;
    camera.append(node);
    const {view,paths}=drawBox(node,{...plan.box,marks:layer.marks},"");
    view.setAttribute("viewBox",`${plan.cx-width/2} ${plan.cy-height/2} ${width} ${height}`);
    view.style.width=view.style.height="100%";
    anchors.forEach((edge,k)=>{
      if(edge.from!==layer.id&&edge.to!==layer.id)return;
      const from=edge.from===layer.id;
      const mark=from?edge.start:edge.end;
      svg(view,"circle",{"data-attach":k+"-"+(from?1:2),cx:mark.localX,cy:mark.localY,r:.034,fill:"var(--axis)"});
    });
    const focus=()=>{
      if(id!=="root")return pick(id,"base");
      const role=layer.id==="exponent"||layer.id==="base"?"base":layer.id;
      pick(id,role);
    };
    layer.marks.forEach(m=>{
      const b=ink(m);
      const hit=svg(view,"rect",{x:b.left-.035,y:b.top-.06,width:b.right-b.left+.07,height:b.bottom-b.top+.12,
        fill:"transparent","data-hit":m.occurrence});
      hit.onclick=focus;
    });
    return {node,paths,joined:view.querySelector<SVGPathElement>("[data-join]"),pins:[...view.querySelectorAll("circle")]};
  });
  flat.paths.forEach(path=>path.onclick=()=>pick(id,"base"));
  function paint(p:number,angle:number,mode:Separation,selected:Example,role:string,cross:boolean){
    const active=id===selected;
    const turn=active||mode==="spread";
    const frame=depthPose(plan,turn?p:0,angle,mode);
    choose.setAttribute("aria-pressed",String(active));
    camera.hidden=mode==="flat";
    for(const [k,layer] of frame.layers.entries()){
      const {node,paths,joined,pins}=levels[k]!;
      for(const pin of pins)pin.style.display=frame.edges[Number(pin.dataset["attach"]!.split("-")[0])]!.visible?"":"none";
      node.style.transform=layer.css;
      node.dataset["depth"]=String(layer.z);
      for(const [j,m] of layer.marks.entries()){
        const state=paintRole(m,active?role:"",cross);
        const family=state.identityFamily;
        const copy=flat.paths[plan.box.marks.indexOf(m)]!;
        paths[j]!.dataset["family"]=copy.dataset["family"]=family;
        if(m.assembly){
          if(joined)joined.dataset["family"]=family;
          const contour=flat.view.querySelector<SVGPathElement>("[data-join]");
          if(contour)contour.dataset["family"]=family;
        }
      }
    }
    for(const [k,edge] of frame.edges.entries()){
      const line=lines[k]!;
      line.style.display=edge.visible?"":"none";
      line.setAttribute("x1",String(edge.start.x));line.setAttribute("y1",String(edge.start.y));
      line.setAttribute("x2",String(edge.end.x));line.setAttribute("y2",String(edge.end.y));
    }
    return frame.risk;
  }
  return {paint,panel};
}

export function mount(root:HTMLElement){
  root.innerHTML=`<div class="layer-study">
    <div class="controls cases"><button>Two sums</button><button>Inside a radical</button></div>
    <div class="panel controls modes"><button>Lift just the base</button><button>Separate layers</button><button>Flat</button>
      <label><input type="checkbox"><span></span></label></div>
    <div class="scope controls"></div>
    <p class="scope-note"></p>
    <div class="pairing scenes"></div>
    <p class="obstruction note" role="status"></p>
    <div class="turn"><label>Turn <input type="range" min="-42" max="42" value="-6" aria-label="Turn the layers"></label>
      <button>Reset angle</button></div>
    <div class="scrub"></div>
    <p class="line note foot"></p>
  </div>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const buttons=(s:string)=>[...root.querySelectorAll<HTMLButtonElement>(s+" button")];
  const angle=root.querySelector<HTMLInputElement>(".turn input")!;
  const match=root.querySelector<HTMLInputElement>(".modes input")!;
  const cases=buttons(".cases"),modes=buttons(".modes");
  const media=matchMedia("(prefers-reduced-motion: reduce)");
  const query=new URLSearchParams(location.search).get("case");
  let example:Example=query==="root"||query==="inside"?query:"outside",role="base",p=0;
  let mode:Separation=example==="root"?"spread":"lift";
  const options:Separation[]=["lift","spread","flat"];
  const scenes=(["outside","inside","root"] as const).map(id=>drawing(at(".scenes"),id,pick));
  const aspects=choices.map(([name,title])=>button(at(".scope"),title,()=>pick("root",name)));
  function pick(id:Example,next:string){
    player.pause();
    if(id!==example&&(id==="root"||example==="root")&&mode!=="flat")mode=id==="root"?"spread":"lift";
    example=id;role=next;
    paint();
  }
  function paint(){
    const effective=media.matches?"flat":mode;
    const radical=example==="root",flat=effective==="flat";
    cases.forEach((b,i)=>b.setAttribute("aria-pressed",String(radical===(i===1))));
    modes.forEach((b,i)=>{
      b.setAttribute("aria-pressed",String(effective===options[i]));
      b.disabled=media.matches&&i!==2;
    });
    aspects.forEach((b,i)=>b.setAttribute("aria-pressed",String(role===choices[i]![0])));
    at(".scope").hidden=!radical;
    at(".scope-note").hidden=!radical;
    at(".scope-note").textContent=choices.find(([id])=>role===id)?.[2]??"";
    at(".modes span").textContent=radical?" Mark both additions":" Mark each local j";
    at(".scenes").classList.toggle("single",radical);
    at(".scenes").classList.toggle("rest",flat);
    at(".turn").hidden=at(".scrub").hidden=flat;
    let risk=false;
    for(const scene of scenes){
      scene.panel.hidden=radical!==(scene.panel.dataset["example"]==="root");
      if(!scene.panel.hidden&&scene.paint(p,angle.valueAsNumber,effective,example,role,match.checked))risk=true;
    }
    const warning=risk?"At this angle parts can overlap. Reset the angle or use the flat reading above.":"";
    if(at(".obstruction").textContent!==warning)at(".obstruction").textContent=warning;
    at(".foot").textContent=radical?"The two additions have different parents. Marking both does not move them to a new layer.":
      "Each j runs over the same finite list in its own sum. In blue you can trace each counter and its use. The two sums need not agree.";
  }
  const player=timeline(at(".scrub"),{id:"layers",label:"Separation",durationMs:distributionMs,
    initial:.9,stops:["Together","Apart"],reading:n=>n===0?"Read the original expression.":"Trace the attachment back to its parent.",
    paint:progress=>{p=progress;paint();}});
  cases.forEach((b,i)=>b.onclick=()=>pick(i===0?"outside":"root","base"));
  modes.forEach((b,i)=>b.onclick=()=>{player.pause();mode=options[i]!;if(mode==="lift")role="base";paint();});
  angle.oninput=()=>{player.pause();paint();};
  buttons(".turn")[0]!.onclick=()=>{angle.value="-6";paint();};
  match.onchange=paint;
  media.addEventListener("change",paint);
  return {pause:player.pause,dispose(){media.removeEventListener("change",paint);player.dispose();root.replaceChildren();}};
}
