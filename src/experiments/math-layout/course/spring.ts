import { springReading } from "./spring-reading.ts";
import { timeline } from "../night/timeline.ts";
import { number } from "../night/dom.ts";
import { controls,horizon,keys,standard,type Setting,type Spring,type Instant } from "./orbit.ts";
import { address,prepareFree,release,type Run } from "./spring-run.ts";
import { apparatus } from "./spring-figure.ts";
import { graphs } from "./spring-plot.ts";
import "./spring.css";

const template=`<div class="spring-lab">
  <div class="spring-pair">
    <section class="bench">
      <div id="apparatus"></div>
      <div id="time"></div>
      <p id="finding"></p>
    </section>
    <section class="paths" aria-label="Three readings at one time"></section>
  </div>
  <section class="tune">
    <div class="controls">
      <h2>Change the release</h2>
      <button id="reset">Reset release</button>
      <a id="instant">Link to this instant</a>
    </div>
    <div class="parameters"></div>
    <div id="parameters-extra"></div>
    <p class="note">Drag the block to release it again. Drag any curve to move through time.
      The vertical scales adapt to the experiment.</p>
  </section>
  <div id="teaching"></div>
  <div class="controls crosslink" id="systems"></div>
</div>`;

type Study<T extends Run>={
  prepare(s:Spring,search:URLSearchParams):T;
  read(lab:HTMLElement,search:URLSearchParams,signal:AbortSignal,commit:()=>void,seek:(p:number)=>void):(run:T,f:Instant)=>void;
  observation(run:T,f:Instant):string;
};

export function springLab<T extends Run>(root:HTMLElement,study:Study<T>) {
  const search=new URLSearchParams(location.search);
  let run=study.prepare(release(search),search);
  root.innerHTML=template;
  const at=(selector:string)=>root.querySelector<HTMLElement>(selector)!;
  const link=root.querySelector<HTMLAnchorElement>("#instant")!;
  const controller=new AbortController(),signal=controller.signal;
  const sliders=new Map<Setting,HTMLInputElement>();
  const seek=(p:number)=>{clock.pause();clock.seek(p);};
  const showReading=study.read(at(".spring-lab"),search,signal,()=>{
    clock.pause();run=study.prepare(run.s,search);rebuild();paint(clock.position());
  },seek);
  const systems=[["spring","Free motion"],["loss","Damping"],["drive","Periodic drive"]] as const;
  const links=systems.filter(([key])=>key!==search.get("view")).map(([key,title])=>{
    const a=document.createElement("a");a.textContent=title;
    at("#systems").append(a);
    return {key,a};
  });
  const traces=graphs(at(".paths"),signal,seek);
  const mass=apparatus(at("#apparatus"),signal,x=>{
    const input=sliders.get("startM")!;
    input.value=String(x);
    set("startM",input.valueAsNumber,true);
  });
  for(const key of keys){
    const {label,unit,min,max,step}=controls[key];
    const group=document.createElement("label");
    group.innerHTML=`<span>${label}</span><output for="${key}"></output>`;
    const input=document.createElement("input");
    input.type="range";input.id=key;input.min=String(min);input.max=String(max);input.step=String(step);
    input.setAttribute("aria-label",label+" in "+unit);
    input.addEventListener("input",()=>set(key,input.valueAsNumber,false),{signal});
    group.append(input);
    at(".parameters").append(group);
    sliders.set(key,input);
  }
  function rebuild(){
    traces.set(run);
    mass.set(run);
    for(const [key,input] of sliders){
      input.value=String(run.s[key]);
      const value=number(run.s[key])+" "+controls[key].unit;
      input.setAttribute("aria-valuetext",value);
      at(`[for="${key}"]`).textContent=value;
    }
  }
  function set(key:Setting,value:number,restart:boolean){
    clock.pause();
    run=study.prepare({...run.s,[key]:value},search);
    rebuild();
    if(restart)clock.seek(0);
    paint(clock.position());
  }

  function paint(p:number){
    const f=run.at(horizon*p);
    mass.show(run,f);traces.show(run,f);showReading(run,f);
    at("#finding").textContent=study.observation(run,f);
    const current=address(run.s,p,search);
    link.href=current;
    for(const {a,key} of links){
      const next=new URLSearchParams(current);
      next.set("view",key);
      next.delete("role");
      a.href="?"+next+"#course";
    }
  }
  rebuild();
  const clock=timeline(at("#time"),{id:"spring.release",label:"Time since release",
    durationMs:horizon*1000,stops:["0 s","2 s","4 s","6 s","8 s"],continuousTime:true,
    reading:beat=>"t = "+(beat*2).toFixed(3)+" s",paint});
  at("#reset").addEventListener("click",()=>{
    clock.pause(); run=study.prepare(standard,search);rebuild();clock.seek(0);paint(0);
  },{signal});
  return {pause:clock.pause,dispose(){controller.abort();clock.dispose();}};
}

export function mount(root:HTMLElement){
  return springLab(root,{prepare:prepareFree,read:springReading,observation(run,f){
    const ratio=run.amplitude?Math.abs(f.x)/run.amplitude:0;
    return run.amplitude===0?"With no push or displacement the mass stays put.":
      ratio<.04?"Near equilibrium the speed is close to its maximum and acceleration is close to zero.":
      ratio>.997?"Near a turning point the mass is almost still. The spring pulls hardest here.":
      f.x*f.v<0?"The spring pulls in the direction of motion. Speed is increasing.":
      "The spring pulls against the motion. Speed is decreasing.";
  }});
}
