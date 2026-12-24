import {LayoutGap} from "../layout-values.ts";
import {notationView} from "../course/notation-view.ts";
import {signals,bins} from "../night/four-sample.ts";
import {changes,changeNames,library,objectUrl} from "./inventory.ts";
import {contribution,directions,quadraticForm} from "./object-work.ts";
import "./objects.css";

const html=`<section class="objects panel">
  <form class="controls" role="search">
    <input type="search" aria-label="Search objects and roles" placeholder="Find a role or object">
    <select id="filter" aria-label="Kind of change"><option value="">Any change</option></select>
    <select id="matches" aria-label="Matches"></select><button class="primary">Open</button>
    <span class="note" role="status" id="count"></span>
  </form>
  <article>
    <div class="controls"><h2 id="term"></h2><a id="share">Link to this role</a></div>
    <p id="description"></p>
    <div class="pairing" id="forms"></div>
    <div class="controls" id="roles" aria-label="Parts of the expression"></div>
    <p id="detail" aria-live="polite"></p>
    <div id="example" hidden class="line"></div>
    <div class="pairing line">
      <section><h3>When it applies</h3><p id="assumptions"></p></section>
      <section><h3>Near miss</h3><p id="miss"></p></section>
    </div>
    <div class="line"><h3 id="question"></h3>
      <details id="check"><summary>Check your reasoning</summary><p></p></details></div>
    <div class="pairing line">
      <section><h3>Parts and prerequisites</h3><div id="dependencies"></div></section>
      <section><h3>Where it leads</h3><div id="uses"></div></section>
    </div>
    <p class="controls" id="readings"></p>
    <div class="line changes">
      <h2>What changed?</h2><div class="controls" id="kinds"></div>
      <section id="relation" aria-live="polite"></section>
    </div>
    <details class="line"><summary>Object, revision and linked records</summary><pre id="packet"></pre></details>
  </article>
</section>`;
function link(label:string,href:string){
  const a=document.createElement("a");
  a.href=href;
  a.textContent=label;
  return a;
}
function control(text:string){
  const b=document.createElement("button");
  b.type="button";b.textContent=text;
  return b;
}

export function mount(root:HTMLElement){
  const params=new URLSearchParams(location.search);
  const data=library.select(params.get("id")??"fourier.four",params.get("role")??undefined,params.get("rev")??undefined);
  const {entry,selected}=data;
  const {id}=entry;
  const lifecycle=new AbortController(),{signal}=lifecycle;
  root.innerHTML=html;
  const el=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  const search=root.querySelector("input")!;
  const select=root.querySelector<HTMLSelectElement>("#matches")!,filter=root.querySelector<HTMLSelectElement>("#filter")!;
  const open=root.querySelector("form button")!;
  const kinds=[...new Set(changes.map(c=>c.kind))];
  kinds.forEach(k=>filter.add(new Option(changeNames[k],k)));
  function find(){
    const result=library.find(search.value,kinds.find(k=>k===filter.value));
    select.replaceChildren(...result.map(r=>new Option(r.title,r.id)));
    if(result.includes(entry))select.value=id;
    select.disabled=!result.length;
    open.toggleAttribute("disabled",!result.length);
    el("count").textContent=result.length+(result.length===1?" match":" matches");
  }
  find();
  search.addEventListener("input",find,{signal});
  filter.addEventListener("change",find,{signal});
  root.querySelector("form")!.addEventListener("submit",event=>{
    event.preventDefault();
    if(select.value)location.assign(objectUrl(select.value));
  },{signal});
  el("term").textContent=entry.title;
  el("description").textContent=entry.definition;
  el("assumptions").textContent=entry.assumption;
  el("miss").textContent=entry.limit;
  el("question").textContent=data.check.prompt;
  el("check").querySelector("p")!.textContent=data.check.reason;
  el("packet").textContent=JSON.stringify(library.packet(id),null,2);
  function pictures(host:HTMLElement,forms:readonly (typeof entry.forms[number])[]){
    return forms.map(([title,n])=>{
      const section=host.appendChild(document.createElement("section"));
      section.appendChild(document.createElement("h3")).textContent=title;
      const pic=notationView(section,n);
      // Fit a moderately long identity using the SVG viewBox. Retain
      // horizontal travel when further reduction would make it unreadable.
      pic.view.style.maxWidth="100%";
      pic.view.style.minWidth=pic.box.width*.78+"em";
      pic.holder.classList.add("interactive");
      return pic;
    });
  }
  const drawings=pictures(el("forms"),entry.forms);
  let current=selected;
  let illuminate:(role:string)=>void=()=>{};
  let state:Record<string,string>={};
  function linkHere(){
    el("share").setAttribute("href",objectUrl(id,current.id)+(Object.keys(state).length?"&"+new URLSearchParams(state):""));
  }
  const buttons=entry.roles.map(r=>{
    const b=control(r.name);
    b.dataset["role"]=r.id;
    b.addEventListener("click",()=>choose(r),{signal});
    el("roles").append(b);return b;
  });
  function choose(role:typeof selected){
    current=role;
    buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset["role"]===role.id)));
    drawings.forEach(d=>d.focus(role.id));illuminate(role.id);
    el("detail").replaceChildren(role.meaning);
    if(role.component)el("detail").append(" ",link(library.get(role.component).title,objectUrl(role.component)));
    linkHere();
  }
  const example=el("example");
  if(id==="fourier.four"){
    example.hidden=false;
    example.innerHTML=`<div class="controls">
      <label>Samples <select id="signal"></select></label>
      <label>Bin k <select id="bin"></select></label><strong id="result" aria-live="polite"></strong>
      </div><div class="math-scroll"><table>
      <thead><tr><th>n</th><th>Sample</th><th>Turn</th><th>Product</th><th>Sum</th></tr></thead>
      <tbody></tbody></table></div>`;
    const source=example.querySelector<HTMLSelectElement>("#signal")!,bin=example.querySelector<HTMLSelectElement>("#bin")!;
    signals.forEach(v=>source.add(new Option(v.id+"   ["+v.values.join(", ")+"]",v.id)));
    bins.forEach(k=>bin.add(new Option(String(k),String(k))));
    source.value=params.get("signal")??"A";bin.value=params.get("bin")??"1";
    if(!bin.value||!source.value)throw new LayoutGap("coefficient","Choose a listed signal and bin.");
    const body=example.querySelector("tbody")!;
    illuminate=role=>{
      const column=["index","sample","turn","","coefficient"].indexOf(role);
      for(const cell of example.querySelectorAll<HTMLTableCellElement>("td,th"))cell.classList.toggle("chosen",cell.cellIndex===column);
      bin.classList.toggle("chosen",role==="bin");
    };
    function update(){
      const {rows,label}=contribution(source.value,Number(bin.value));
      state={signal:source.value,bin:bin.value};linkHere();
      el("result").textContent=label;
      body.replaceChildren();
      for(const row of rows){
        const tr=body.insertRow();
        for(const item of row)tr.insertCell().textContent=item;
      }
      illuminate(current.id);
    }
    source.addEventListener("change",update,{signal});bin.addEventListener("change",update,{signal});update();
  }
  if(id==="derivative.hessian"){
    example.hidden=false;
    example.innerHTML=`<label>Direction <select id="direction"></select></label>
      <div class="pairing" id="action"></div><p id="result" aria-live="polite"></p>`;
    const choice=example.querySelector("select")!;
    directions.forEach(({a,b},i)=>choice.add(new Option("("+a+", "+b+")",String(i))));
    choice.value=params.get("u")??"0";
    if(!choice.value)throw new LayoutGap("u","Choose a listed direction.");
    function update(){
      const u=directions[choice.selectedIndex]!;
      state={u:choice.value};linkHere();
      const answer=quadraticForm(u.a,u.b);
      el("action").replaceChildren();
      drawings.splice(2,2,...pictures(el("action"),answer.forms));
      drawings.forEach(p=>p.focus(current.id));
      el("result").textContent="The pure terms contribute "+answer.pure+" and the two mixed terms contribute "+
        answer.mixed+". The total is "+answer.total+".";
    }
    choice.addEventListener("change",update,{signal});update();
  }
  root.addEventListener("click",e=>{
    for(const drawing of drawings){
      const key=drawing.pick(e.target);
      if(key){choose(library.select(id,key).selected);break;}
    }
  },{signal});
  choose(current);
  for(const [side,edges] of [["dependencies",data.outgoing],["uses",data.incoming]] as const){
    const host=el(side);
    for(const e of edges){
      const out=side==="dependencies",other=out?e.to:e.from;
      const row=host.appendChild(document.createElement("p"));
      const target=objectUrl(other,!out&&e.kind==="component"?e.role:undefined);
      row.append(link(library.get(other).title,target)," · ",e.kind==="component"?"Component":"Prerequisite"," · ",e.reason);
    }
    if(!edges.length)host.textContent=side==="dependencies"?"No earlier entry is linked here.":"No other object in this set depends on it.";
  }
  for(const [label,href] of entry.readings)el("readings").append(link(label,href));
  if(id==="function.composition")el("readings").append(link("Follow the two uses","passage.html?at=.64#replace"));
  if(id==="complete.square")el("readings").append(link("See this reason in two books","?view=books&show=reason&rev="+entry.revision));
  if(id==="calculus.substitution")el("readings").append(link("Compare both numerators","?view=tables&at=315"));
  const options=kinds.map(kind=>{
    const relation=data.changes.find(c=>c.kind===kind)??changes.find(c=>c.kind===kind)!;
    const b=control(changeNames[kind]);
    b.dataset["kind"]=kind;
    el("kinds").append(b);
    b.addEventListener("click",()=>show(relation),{signal});
    return b;
  });
  function show(c:typeof changes[number]){
    const host=el("relation");
    options.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset["kind"]===c.kind)));
    const name=(key:string)=>link(library.get(key).title,objectUrl(key));
    host.replaceChildren(name(c.from));
    if("to" in c&&c.to!==c.from)host.append(" → ",name(c.to));
    const fact="spelling" in c?c.spelling:"requires" in c?c.requires:c.added;
    host.append(" · ",fact);
    host.appendChild(document.createElement("p")).textContent=c.description;
    host.append(link("Inspect the example",c.example));
  }
  const initial=data.changes[0]??changes[0];
  if(!initial)throw new LayoutGap("relationships","Provide a comparison.");
  show(initial);
  return {dispose(){lifecycle.abort();}};
}
