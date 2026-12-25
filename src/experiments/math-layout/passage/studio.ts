import {isManuscript,manuscripts,manuscriptColors,readingFormula,faces,treatments as depthModes,colors,groups,palettes,palette,ranges,settings,encode,type Paper,type Values} from "./tuning.ts";
import type {Geometry} from "./geometry.ts";
import type {Position} from "./position.ts";
import {movingAt} from "./corridor.ts";
// Let Vite track both files directly. A failed nested PostCSS import can
// stay unresolved in a long-running server after the file appears.
import "./manuscript.css";
import "./studio.css";
import "./quiet.css";
import "./illumination.css";
import "./stationary.css";
import "./depth.css";
import "./enclosed.css";

type Reader={
  root:HTMLElement;rate:HTMLSelectElement;passages:HTMLElement[];
  geometry:()=>Geometry;current:()=>Position;show:(at:Position)=>void;
  pause:()=>void;invalidate:()=>void;address:()=>string;
};
const options=(names:string[])=>names.map(n=>`<option>${n}</option>`).join("");
function panel(){
  const host=document.createElement("aside");
  host.id="studio";
  host.setAttribute("aria-label","Equation layout");
  host.innerHTML=`<button type="button" id="tune" aria-expanded="false" aria-controls="desk">Layout</button>
  <section id="desk" hidden>
    <header><b>Layout</b><button id="guides" aria-pressed="false">Guides</button><button id="hide">Hide</button><button id="close-desk" aria-label="Close layout">×</button></header>
    <div class="freezes">${["Departure","Crossing","Transform","Landing"].map((n,i)=>`<button data-freeze="${i}">${n}</button>`).join("")}</div>
    <div class="scroll">
    <div class="rail-options">
      <label>Manuscript<select id="manuscript">${options(Object.keys(manuscripts))}</select></label>
      <label>Track inputs<select id="tracking"><option value="off">Off</option><option value="webgl">WebGL</option></select></label>
      <output id="tracking-status" aria-live="polite"></output>
    </div>
    <div class="depth-choices">
      <label>Depth<select id="depth">
        <option value="selective">Selective lift</option><option value="whole">Whole lift</option>
        <option value="above">Always above</option><option value="behind">Always behind</option>
      </select></label>
      <label>Reading size<select id="reading-size"><option>Standard · 20</option><option>Balanced · 24</option><option>Reading · 28</option><option>Large · 32</option><option disabled>Custom</option></select></label>
    </div>
    <div class="depth-options">
      <label>Math ink<select id="math-tone"><option>Parchment</option><option>Soft apricot</option><option>Pale rose</option><option>Dusty lavender</option><option>Ivory</option><option>Ice blue</option><option>Cornflower</option><option>Periwinkle</option><option>Glacier</option><option>Wisteria</option><option>Powder blue</option><option>Pale coral</option><option>Orchid</option><option>Silver blue</option><option>Electric lavender</option><option>Dusty rose</option><option disabled>Custom</option></select></label>
    </div>
    <div class="lighting-options">
      <label>Background<select id="paper"><option value="dark">Dark manuscript</option><option value="light">Luminous paper</option></select></label>
      <label>Behind the prose<select id="separation"><option>Blur and feather</option><option>Feather only</option><option>Blur only</option><option>Letters only</option><option disabled>Custom</option></select></label>
    </div>
    <details open><summary>Palette</summary>
    <div class="variants">
      <label>Prose<select id="typeface"><option>Latin Modern</option><option>Sans</option><option>Latin Modern 17</option><option>CMU Bright</option><option>Source Serif 4 Light</option><option>STIX Two Text</option><option>Montserrat Light</option></select></label>
      <label>Pointer<select id="pointer"><option>Triangle</option><option>Grip</option></select></label>
    </div>
    <select id="palette" aria-label="Palette">${options(Object.keys(palettes))}<option disabled>Custom</option></select>
    <div class="swatches">${Object.entries(colors).map(([id,label])=>`<label title="${label}"><input type="color" name="${id}" aria-label="${label}"><span>${label.split(" ").at(0)}</span></label>`).join("")}</div>
    <button data-group="palette">Reset palette</button></details>
    ${groups.map(([name,items],i)=>`<details ${i===0?"open":""}><summary>${name}</summary>
    ${i===3?'<select id="pace" aria-label="Motion preset"><option value="">Motion presets</option><option>Quick</option><option>Regular</option><option>Deliberate</option></select>':""}
    ${i===0?'<label class="lock"><input type="checkbox" name="linked"> Match above and below</label>':""}
    ${Object.entries(items).map(([id,[label,,min,max,step]])=>`<div class="knob">
      <label for="t-${id}">${label}</label><output for="t-${id}"></output>
      <button data-reset="${id}" aria-label="Reset ${label}">↺</button>
      <input type="range" id="t-${id}" name="${id}" min="${min}" max="${max}" step="${step}"></div>`).join("")}
    <button data-group="${i}">Reset ${name.toLowerCase()}</button></details>`).join("")}
    <p>Save two looks to compare at the same moment. Press H to hide or restore controls.</p></div>
    <footer><div>${["A","B"].map(k=>`<button data-save="${k}">Save ${k}</button><button data-load="${k}">Use ${k}</button>`).join("")}</div>
    <div><button id="reset-all">Reset all</button><button id="copy-look">Copy link</button></div>
    <span role="status"></span><input aria-label="Link to these settings" readonly hidden></footer>
  </section>`;
  document.body.append(host);
  return host;
}
export function studio(reader:Reader){
  const {root,rate,pause}=reader;
  const doc=document.querySelector<HTMLElement>("#reading")!;
  const host=panel();
  const button=(id:string)=>host.querySelector<HTMLButtonElement>("#"+id)!;
  const desk=host.querySelector<HTMLElement>("#desk")!;
  const announce=host.querySelector<HTMLElement>("[role=status]")!;
  const fallback=host.querySelector<HTMLInputElement>("[readonly]")!;
  const scheme=host.querySelector<HTMLSelectElement>("#palette")!;
  const inputs=Array.from(host.querySelectorAll<HTMLInputElement>("input[name]"));
  const entry=new URL(location.href).searchParams;
  const illuminated=()=>root.dataset["stage"]==="lit";
  const available=()=>root.dataset["stage"]==="prose"||root.dataset["stage"]==="quiet"||illuminated();
  const paperChoice=host.querySelector<HTMLSelectElement>("#paper")!;
  const separation=host.querySelector<HTMLSelectElement>("#separation")!;
  paperChoice.value=entry.get("paper")==="light"?"light":"dark";
  const selectedPaper=():Paper|undefined=>{
    if(root.hasAttribute("data-enclosed"))return "rails";
    if(root.dataset["plane"]==="line")return "line";
    if(root.hasAttribute("data-plane"))return "desk";
    return illuminated()?paperChoice.value==="light"?"light":"dark":undefined;
  };
  const treatments=[
    {lineCover:62,broadCover:15,defocus:1,strength:100},
    {lineCover:62,broadCover:15,defocus:0,strength:100},
    {lineCover:0,broadCover:0,defocus:1.8,strength:0},
    {lineCover:0,broadCover:0,defocus:0,strength:100}
  ];
  const typeface=host.querySelector<HTMLSelectElement>("#typeface")!;
  const depth=host.querySelector<HTMLSelectElement>("#depth")!;
  const readingSize=host.querySelector<HTMLSelectElement>("#reading-size")!;
  const pointer=host.querySelector<HTMLSelectElement>("#pointer")!;
  let paper=selectedPaper();
  let quiet=!!paper||root.dataset["stage"]==="quiet";
  let values=settings(available()?entry.get("layout"):null,quiet,paper);
  const mode=depthModes.find(value=>value===entry.get("depth"));
  if(mode&&paper==="line")values.treatment=mode;
  const theme=host.querySelector<HTMLSelectElement>("#manuscript")!;
  const tracking=host.querySelector<HTMLSelectElement>("#tracking")!;
  tracking.value=entry.get("tracking")==="webgl"?"webgl":"off";
  if(paper==="rails"&&!entry.has("layout")){
    const name=entry.get("theme");
    if(isManuscript(name))values={...values,...manuscriptColors(name)};
  }
  let defaults=settings(null,quiet,paper);
  const previous=new Map<string,Values>();
  const preset=()=>paper??(quiet?"quiet":"prose");
  if(entry.has("rate")&&Array.from(rate.options).some(o=>o.value===entry.get("rate")))values.speed=Number(rate.value);
  const write=(url:URL)=>{
    const data=encode(values,quiet,paper);
    url.searchParams.delete("theme");
    if(paper==="rails"&&tracking.value==="webgl")url.searchParams.set("tracking","webgl");
    else url.searchParams.delete("tracking");
    if(paper==="line")url.searchParams.set("depth",values.treatment);
    else url.searchParams.delete("depth");
    if(illuminated()&&paper&&(paper==="light"||paper==="dark"))url.searchParams.set("paper",paper);
    else url.searchParams.delete("paper");
    if(available()&&data!=="{}")url.searchParams.set("layout",data);
    else url.searchParams.delete("layout");
  };
  const tone=host.querySelector<HTMLSelectElement>("#math-tone")!;
  const inks=["#eacb99","#f2b795","#e7afba","#c5b4ec","#e3d6b6","#a6ceff","#91aeff","#a9b8ff","#85c8f4","#c0adf5","#a2bcd9","#f1a99c","#d8a7e6","#b4c8e5","#aaa0ff","#e5a9be"];
  const inherited=new Option("Text color");
  tone.prepend(inherited);
  tone.onchange=()=>update({math:tone.selectedIndex===0?manuscripts[values.theme].ink:inks[tone.selectedIndex-1]});
  theme.onchange=()=>{if(isManuscript(theme.value))update(manuscriptColors(theme.value));};
  tracking.onchange=()=>update({});
  // Untuned modes retain the last studio preset for the return trip.
  // Only the mounted stage can claim the document's palette.
  function syncManuscript(){
    const page=document.documentElement;
    if(root.hasAttribute("data-enclosed"))page.dataset["manuscript"]=values.theme;
    else delete page.dataset["manuscript"];
  }
  const update=(change:object,refresh=true)=>{
    const next={...values,...change};
    if(paper==="rails"&&"size" in change&&!("formula" in change)&&values.formula===readingFormula(values.size))
      next.formula=readingFormula(next.size);
    values=settings(JSON.stringify(next),quiet,paper);
    const line=paper==="line"||paper==="rails";
    host.toggleAttribute("data-enclosed",paper==="rails");
    if(paper==="rails")host.style.setProperty("--control-size",values.size+"px");
    else host.style.removeProperty("--control-size");
    root.toggleAttribute("data-track",paper==="rails"&&tracking.value==="webgl");
    theme.value=values.theme;
    syncManuscript();
    inherited.hidden=paper!=="rails";
    const followsText=paper==="rails"&&manuscripts[values.theme].ink===values.math;
    root.toggleAttribute("data-custom-math",!followsText);
    typeface.selectedIndex=faces.indexOf(values.face);
    for(const option of typeface.options)option.hidden=!line&&option.index>1;
    depth.value=values.treatment;
    root.dataset["depth"]=values.treatment;
    root.dataset["face"]=values.face;
    readingSize.selectedIndex=[20,24,28,32].indexOf(values.size);
    if(readingSize.selectedIndex<0)readingSize.selectedIndex=4;
    pointer.selectedIndex=values.triangle?0:1;
    root.toggleAttribute("data-roman",values.roman);
    root.toggleAttribute("data-triangle",!line&&values.triangle);
    host.toggleAttribute("data-quiet",quiet);
    host.toggleAttribute("data-lit",!!paper);
    host.toggleAttribute("data-fixed",paper==="desk"||line);
    host.toggleAttribute("data-line",line);
    host.querySelector('label[for="t-land"]')!.textContent=line?"Study result":"Landing";
    host.querySelector('label[for="t-indent"]')!.textContent=line?"Gap after rail":"Stage indent";
    tone.selectedIndex=followsText?0:inks.includes(values.math)?inks.indexOf(values.math)+1:inks.length+1;
    const labels=line?["Read","Start","Halfway","Result"]:paper==="desk"?["Read","Crossing","Transform","Result"]:["Departure","Crossing","Transform","Landing"];
    host.querySelectorAll("[data-freeze]").forEach((b,i)=>b.textContent=labels[i]!);
    if(paper)root.dataset["paper"]=paper==="light"||paper==="rails"&&values.theme==="Paper"?"light":"dark";
    else delete root.dataset["paper"];
    const effect=treatments.findIndex(t=>Object.entries(t).every(([k,n])=>Reflect.get(values,k)===n));
    separation.selectedIndex=effect<0?4:effect;
    for(const option of scheme.options){
      option.hidden=paper?option.value!=="Custom"&&option.value!==(paper==="dark"?"Dark manuscript":"Luminous paper"):
        ["Dark manuscript","Luminous paper"].includes(option.value);
    }
    host.toggleAttribute("data-roman",values.roman);
    for(const input of inputs){
      const key=input.name,value=Reflect.get(values,key);
      if(input.type==="checkbox"){input.checked=values.linked;continue;}
      input.value=String(value);
      if(input.type==="color"){
        doc.style.setProperty("--t-"+key,key==="math"&&followsText?"var(--ink)":value);
        continue;
      }
      input.disabled=key==="below"&&values.linked;
      const unit=Reflect.get(ranges,key)[5];
      const formatted=value+unit;
      input.parentElement!.querySelector("output")!.textContent=formatted;
      input.setAttribute("aria-valuetext",formatted);
      doc.style.setProperty("--t-"+key,String(value));
    }
    scheme.value=Object.entries(palettes).find(([,inks])=>Object.keys(colors).every((k,i)=>Reflect.get(values,k)===inks[i]))?.[0]??"Custom";
    rate.querySelector("[data-extra]")?.remove();
    if(!Array.from(rate.options).some(o=>o.value===String(values.speed))){
      const option=new Option(values.speed+"×",String(values.speed));
      option.dataset["extra"]="";
      rate.add(option);
    }
    rate.value=String(values.speed);
    if(refresh){
      announce.textContent="";
      fallback.hidden=true;
      pause();
      reader.invalidate();
    }
  };
  update({},false);
  typeface.onchange=()=>update({face:faces[typeface.selectedIndex]});
  depth.onchange=()=>update({treatment:depth.value});
  readingSize.onchange=()=>update({size:[20,24,28,32][readingSize.selectedIndex]});
  pointer.onchange=()=>update({triangle:pointer.selectedIndex===0});
  function switchMode(){
    const nextPaper=selectedPaper();
    const next=!!nextPaper||root.dataset["stage"]==="quiet";
    if(!available()||next===quiet&&paper===nextPaper){syncManuscript();return;}
    previous.set(preset(),values);
    paper=nextPaper;
    quiet=next;
    defaults=settings(null,quiet,paper);
    update(previous.get(preset())??defaults,false);
  }
  paperChoice.onchange=()=>{
    paper=selectedPaper();
    defaults=settings(null,quiet,paper);
    update(Object.fromEntries(Object.keys(colors).map(k=>[k,Reflect.get(defaults,k)])));
  };
  separation.onchange=()=>update(treatments[separation.selectedIndex]!);
  for(const input of inputs)input.oninput=()=>update({[input.name]:input.type==="checkbox"?input.checked:
    input.type==="range"?input.valueAsNumber:input.value});
  scheme.onchange=()=>update(palette(Object.values(palettes)[scheme.selectedIndex]!));
  const pace=host.querySelector<HTMLSelectElement>("#pace")!;
  pace.onchange=()=>{
    const preset=[null,{prepare:850,land:240,speed:1.25},{prepare:1350,land:440,speed:1},
      {prepare:2200,land:700,speed:.8}][pace.selectedIndex];
    if(preset)update(preset);
    pace.selectedIndex=0;
  };
  const open=(show:boolean)=>{
    desk.hidden=!show;
    button("tune").hidden=show;
    button("tune").setAttribute("aria-expanded",String(show));
    if(show)pause();
  };
  button("tune").onclick=()=>open(true);
  button("close-desk").onclick=()=>open(false);
  button("guides").onclick=()=>{
    const on=root.toggleAttribute("data-guides");
    button("guides").setAttribute("aria-pressed",String(on));
  };
  // The enclosing article opens as a reading surface. Keep both the
  // keyboard entry point and the inline example independent of tapping.
  const reveal=()=>document.body.removeAttribute("data-clean");
  const tools=document.createElement("button");
  tools.id="show-tools";
  tools.textContent="Show reading tools";
  tools.setAttribute("aria-keyshortcuts","H");
  doc.prepend(tools);
  tools.onclick=()=>{reveal();doc.querySelector<HTMLButtonElement>("#play")!.focus({preventScroll:true});};
  const explore=document.createElement("button");
  explore.id="try-tools";
  explore.textContent="Explore this example";
  doc.querySelector(".trial-controls")!.before(explore);
  explore.onclick=()=>{reveal();doc.querySelector<HTMLSelectElement>("#argument-value")!.focus({preventScroll:true});};
  const hide=()=>{
    if(document.body.toggleAttribute("data-clean")&&paper==="rails"){
      open(false);
      doc.querySelector<HTMLDetailsElement>("#options")!.open=false;
    }
  };
  button("hide").onclick=hide;
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"){open(false);if(paper!=="rails")reveal();}
    if(available()&&root.hasAttribute("data-live")&&event.key.toLowerCase()==="h"&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&
      !event.repeat&&!(event.target instanceof Element&&event.target.closest("textarea,input,select,[contenteditable],dialog")))hide();
  });
  document.addEventListener("click",event=>{
    const target=event.target;
    if(!(target instanceof Element)||target.closest("button,a,input,select,svg,summary"))return;
    if(paper==="rails"){
      // A drag, a reread and a text selection each own their gesture.
      if(!root.hasAttribute("data-live")||!window.getSelection()?.isCollapsed||
          target.closest("nav,#studio,dialog,details,textarea,label,.cue,.energy-derivation-rail,[data-derivation-handle]"))return;
      if(target.matches("body,#reading,#example,#argument,.travel,[data-state],[data-move]"))hide();
      else reveal();
    }else reveal();
  });
  for(const b of host.querySelectorAll<HTMLButtonElement>("[data-freeze]"))b.onclick=()=>{
    pause();
    const {move}=reader.current(),s=reader.geometry().spans[move]!;
    const stops=s.fixed?.enclosed?[(s.fixed.top-s.start)/s.length,s.begin,movingAt(s,.5),s.finish]:s.fixed?.radius?[s.fixed.steps==="actions"? .15 : s.enter,s.begin,(s.begin+s.finish)/2,s.finish]:s.fixed?
      [s.enter,((s.fixed.top+s.fixed.bottom)/2-s.start)/s.length,movingAt(s,.56),1]:
      [quiet?s.enter+(s.begin-s.enter)*.2:Math.min(.55*Math.max(1,values.departure*s.em),.55*s.lead)/s.length,
        (s.enter+s.begin)/2,movingAt(s,.56),paper?movingAt(s,.94):(s.finish+s.midpoint)/2];
    reader.show({move,travel:stops[Number(b.dataset["freeze"])]!});
  };
  for(const b of host.querySelectorAll<HTMLButtonElement>("[data-reset]"))b.onclick=()=>{
    const key=b.dataset["reset"]!;
    const value=paper==="rails"&&key==="formula"?readingFormula(values.size):Reflect.get(defaults,key);
    update({[key==="below"&&values.linked?"above":key]:value});
  };
  for(const b of host.querySelectorAll<HTMLButtonElement>("[data-group]"))b.onclick=()=>{
    const group=b.dataset["group"]!;
    if(group==="palette"&&paper==="rails"){update(manuscriptColors(values.theme));return;}
    const keys=group==="palette"?Object.keys(colors):Object.keys(groups[Number(group)]![1]);
    if(group==="0")keys.push("linked");
    update(Object.fromEntries(keys.map(key=>[key,Reflect.get(defaults,key)])));
  };
  button("reset-all").onclick=()=>update(defaults);
  for(const b of host.querySelectorAll<HTMLButtonElement>("[data-save],[data-load]")){
    const slot=b.dataset["load"]??b.dataset["save"]!;
    b.onclick=()=>{
      const key=(paper?"kp.lit."+paper+".1.":quiet?"kp.quiet.layout.1.":"kp.prose.layout.1.")+slot;
      try{
        if(b.dataset["save"]){
          localStorage.setItem(key,encode(values,quiet,paper));
          announce.textContent="Saved "+slot;
        }else{
          const saved=localStorage.getItem(key);
          if(saved===null){announce.textContent="Save "+slot+" first";return;}
          update(settings(saved,quiet,paper));
          announce.textContent="Showing "+slot;
        }
      }catch{announce.textContent="Storage unavailable. Copy a link instead.";}
    };
  }
  button("copy-look").onclick=async()=>{
    pause();
    const url=reader.address();
    try{await navigator.clipboard.writeText(url);announce.textContent="Link copied";}
    catch{fallback.hidden=false;fallback.value=url;fallback.select();announce.textContent="Copy the selected link";}
  };
  return {values:()=>values,switchMode,write,speed:()=>update({speed:Number(rate.value)})};
}
