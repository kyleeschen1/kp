import {initialSettings,opticalWeight,paletteName} from "./optics.ts";
import {pairedSection} from "./section-client.ts";
import {marks} from "./drawing.ts";
import {plate} from "./plate.ts";
import {keys,motion,readout,studies,unit,views,type Key,type Plane,type Study,type Treatment} from "./studies.ts";
import {LayoutGap} from "../layout-values.ts";

const html=document.documentElement,nav=document.querySelector("nav")!;
const params=new URLSearchParams(location.search);
const inputs=document.querySelectorAll<HTMLInputElement>(".knob input");
const pick=(id:string)=>document.querySelector<HTMLSelectElement>("#"+id)!;
const field=(id:string)=>document.querySelector<HTMLInputElement>("#"+id)!;
const theme=pick("theme"),view=pick("view"),width=pick("width"),jump=pick("jump");
const tune=document.querySelector<HTMLButtonElement>("#tune")!,panel=document.getElementById("tuning")!;
const status=nav.querySelector<HTMLElement>("[role=status]")!;
const symbols=new Map(Array.from(document.querySelector<HTMLTemplateElement>("#glyphs")!.content.children,
  el=>[el.getAttribute("data-symbol"),el.innerHTML]));
const notate=(value:string)=>symbols.get(value)??value;
const initial=paletteName(params.get("theme"));
const controls=initialSettings(initial,params),defaults=initialSettings(initial);
let section:ReturnType<typeof pairedSection>|undefined;

function saveAt(hash:string){
  const query=params.toString();
  history.replaceState(null,"",location.pathname+(query?"?"+query:"")+hash);
}
function save(){saveAt(location.hash);}
function select(el:HTMLSelectElement,fallback:string){
  const value=params.get(el.id);
  el.value=value&&Array.from(el.options).some(o=>o.value===value)?value:fallback;
}
select(theme,initial);
select(width,"auto");
select(view,"all");
function palette(){
  html.dataset["manuscript"]=theme.value;
  for(const key of ["ink","paper"]){
    const value=params.get(key);
    if(value&&/^[0-9a-f]{6}$/i.test(value))html.style.setProperty("--"+key,"#"+value);
    else html.style.removeProperty("--"+key);
    field(key).value=getComputedStyle(html).getPropertyValue("--"+key).trim();
  }
}
function presentation(){
  html.dataset["view"]=view.value;
  html.style.setProperty("--plate-width",width.value==="auto"?"100%":width.value+"px");
  const weight=opticalWeight(controls);
  html.style.setProperty("--point-scale",String(weight.point/controls.point));
  html.style.setProperty("--pen",weight.pen+"px");
  html.style.setProperty("--ink-grade",weight.prose+"px");
  html.style.setProperty("--math-grade",weight.math+"px");
  html.style.setProperty("--label-size",controls.label+"px");
  for(const key of ["axes","major","minor","curve"] as const)
    html.style.setProperty("--"+(key==="axes"?"axis-ink":key),controls[key]+"%");
  section?.repaint();
}
nav.hidden=false;
palette();
presentation();

type Drawing={el:HTMLElement;mode:Treatment;plane?:Plane;ink:SVGPathElement[]};
type Row={study:Study;drawings:Drawing[];value:number};
const rows:Row[]=studies.map(study=>{
  const section=document.getElementById(study.id)!;
  const drawings=views.map(mode=>({mode,el:section.querySelector<HTMLElement>(`[data-mode="${mode}"] .plane`)!,ink:[]}));
  return {study,drawings,value:motion(study.id)?.initial??0};
});
function render(row:Row,d:Drawing,size:number){
  if(size<150)return;
  const {g,drawing}=plate(row.study,d.mode,controls,size,row.value,notate);
  d.el.innerHTML=drawing;
  d.plane=g;
  d.ink=Array.from(d.el.querySelectorAll<SVGPathElement>(".ink path"));
}
let pending=0;
function redraw(){
  if(pending)return;
  pending=requestAnimationFrame(()=>{
    pending=0;
    // Read the visible widths together before any SVG replacement triggers layout.
    const visible=rows.flatMap(row=>row.drawings.map(d=>({row,d,width:d.el.getBoundingClientRect().width})));
    for(const {row,d,width} of visible)render(row,d,width);
  });
}
const observer=new ResizeObserver(entries=>{
  for(const e of entries){
    if(e.target===nav){
      html.style.setProperty("--nav-height",nav.getBoundingClientRect().height+"px");
      continue;
    }
    for(const row of rows){
      const drawing=row.drawings.find(d=>d.el===e.target);
      if(drawing&&drawing.plane?.width!==e.contentRect.width)render(row,drawing,e.contentRect.width);
    }
  }
});
observer.observe(nav);
for(const row of rows)for(const drawing of row.drawings)observer.observe(drawing.el);

// During a scrub only the affected ink moves. Axes, text and SVG owners
// survive every frame, including a direction change at the tangent.
let halt=()=>{};
function stop(){halt();section?.pause();}
section=pairedSection(params,()=>saveAt("#saddle"),()=>halt());
for(const row of rows){
  const {id,title}=row.study,m=motion(id);
  if(!m)continue;
  const group=document.querySelector<HTMLElement>("#"+id+" .motion")!;
  const button=group.querySelector("button")!,slider=group.querySelector("input")!,output=group.querySelector("output")!;
  group.hidden=false;
  function show(t:number){
    row.value=t;
    slider.value=String(100*t);
    output.value=readout(id,t);
    slider.setAttribute("aria-valuetext",output.value);
    for(const d of row.drawings){
      if(!d.plane)continue;
      const next=marks(row.study,d.plane,controls,t);
      if(next.length!==d.ink.length)throw new LayoutGap(id,"Keep the same marks throughout a scrub.");
      next.forEach(({d:path},i)=>d.ink[i]!.setAttribute("d",path));
    }
  }
  function record(){
    params.set(id,String(row.value));
    saveAt("#"+id);
  }
  const value=Number(params.get(id));
  show(params.has(id)&&Number.isFinite(value)&&value>=0&&value<=1?value:m.initial);
  // Dragging can easily exceed the browser's History API rate limit.
  slider.oninput=()=>{stop();show(slider.valueAsNumber/100);};
  slider.onchange=record;
  let frame=0;
  button.onclick=()=>{
    const playing=!!frame;
    stop();
    if(playing)return;
    const start=performance.now(),from=row.value===1?0:row.value;
    button.textContent="Pause";
    button.setAttribute("aria-label","Pause "+title);
    halt=()=>{
      cancelAnimationFrame(frame);frame=0;
      button.textContent="Play";button.setAttribute("aria-label","Play "+title);
      halt=()=>{};record();
    };
    function play(now:number){
      const t=Math.min(1,from+Math.max(0,now-start)/3800);
      show(t);
      if(t===1)halt();
      else frame=requestAnimationFrame(play);
    }
    frame=requestAnimationFrame(play);
  };
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
window.addEventListener("pagehide",()=>stop());

function refresh(k:Key){
  const input=field(k);
  input.value=String(controls[k]);
  const text=unit(k,controls[k]);
  input.setAttribute("aria-valuetext",text);
  nav.querySelector<HTMLOutputElement>(`output[for="${k}"]`)!.value=text;
}
for(const input of inputs){
  const k=keys.find(key=>key===input.id);
  if(!k)throw new LayoutGap(input.id,"Choose a defined graph control.");
  refresh(k);
  input.oninput=()=>{
    controls[k]=input.valueAsNumber;
    refresh(k);
    presentation();
    if(!["axes","curve","pen","major","minor","math","prose","weight"].includes(k))redraw();
    if(controls[k]===defaults[k])params.delete(k);
    else params.set(k,input.value);
  };
  input.onchange=save;
}
for(const el of [theme,view,width])el.onchange=()=>{
  params.set(el.id,el.value);
  if(el===theme){
    const chosen=paletteName(theme.value);
    Object.assign(defaults,initialSettings(chosen));
    Object.assign(controls,initialSettings(chosen,params));
    keys.forEach(refresh);
    params.delete("ink");params.delete("paper");palette();
  }
  presentation();redraw();save();
};
for(const k of ["ink","paper"] as const){
  const input=field(k);
  input.oninput=()=>{
    html.style.setProperty("--"+k,input.value);
    params.set(k,input.value.slice(1));
    section?.repaint();
  };
  input.onchange=save;
}
tune.onclick=()=>{
  panel.hidden=!panel.hidden;
  tune.setAttribute("aria-expanded",String(!panel.hidden));
  tune.querySelector("span")!.textContent=panel.hidden?"+":"−";
};
nav.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!panel.hidden){tune.click();tune.focus();}
});
document.getElementById("reset")!.onclick=()=>{
  for(const k of keys){controls[k]=defaults[k];params.delete(k);refresh(k);}
  params.delete("ink");params.delete("paper");
  palette();presentation();redraw();save();
};
document.getElementById("copy")!.onclick=async()=>{
  stop();save();
  try{await navigator.clipboard.writeText(location.href);status.textContent="Link copied";}
  catch{status.textContent="Copy the current address from the address bar.";}
  setTimeout(()=>{status.textContent="";},3000);
};
function locate(){
  const id=location.hash.slice(1);
  if(id==="saddle"||studies.some(s=>s.id===id))document.getElementById(id)!.scrollIntoView({block:"start"});
}
jump.onchange=()=>{
  stop();
  history.pushState(null,"","#"+jump.value);
  jump.value="";
  locate();
};
window.addEventListener("hashchange",locate);
// A deep link needs both the finished type and the first responsive
// projections above the target before resolving its scroll position.
window.addEventListener("load",async()=>{
  await document.fonts.ready;
  requestAnimationFrame(()=>requestAnimationFrame(locate));
},{once:true});
