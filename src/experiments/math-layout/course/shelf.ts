import { LayoutGap } from "../layout-values.ts";
import { catalog,shelfUrl } from "./catalog.ts";
import { mechanics } from "./mechanics-catalog.ts";
import { methodsCatalog } from "./methods-catalog.ts";
import { notationView } from "./notation-view.ts";
import "./shelf.css";

const library=catalog([...mechanics,...methodsCatalog]);
function link(label:string,href:string){
  const a=document.createElement("a");
  a.textContent=label;a.href=href;
  return a;
}

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel shelf">
    <form class="controls" role="search">
      <input type="search" placeholder="Find a definition" aria-label="Search definitions">
      <select id="catalog" aria-label="Object"></select>
      <button>Open</button><span class="note" id="count" role="status"></span>
      <a id="visit">Link to this role</a>
    </form>
    <article>
      <h2 id="term"></h2><p id="definition"></p>
      <div id="forms" class="pairing"></div>
      <div id="roles" class="controls"></div>
      <p id="detail" aria-live="polite"></p>
      <div class="pairing line">
        <section><h3>Assumptions</h3><p id="assumption"></p></section>
        <section><h3>Watch for</h3><p id="limit"></p></section>
      </div>
      <div class="pairing line">
        <section><h3>Parts and prerequisites</h3><div id="needs"></div></section>
        <section><h3>Where it appears</h3><div id="uses"></div><div id="passages" class="controls"></div></section>
      </div>
      <details class="line"><summary>Object, dependencies and reading links</summary><pre></pre></details>
    </article>
  </section>`;
  const q=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const search=root.querySelector("input")!,select=root.querySelector("select")!,open=root.querySelector("button")!;
  const params=new URLSearchParams(location.search),controller=new AbortController(),signal=controller.signal;
  const record=library.get(params.get("id")??"spring.energy");
  const {id,roles}=record;
  function find(){
    const matches=library.find(search.value);
    select.replaceChildren(...matches.map(r=>new Option(r.area+" · "+r.title,r.id)));
    if(!search.value)select.value=id;
    open.disabled=select.disabled=!matches.length;
    q("#count").textContent=matches.length+(matches.length===1?" match":" matches");
  }
  find();
  search.addEventListener("input",find,{signal});
  q("form").addEventListener("submit",event=>{
    event.preventDefault();
    if(select.value)location.assign(shelfUrl(select.value));
  },{signal});
  select.addEventListener("change",()=>location.assign(shelfUrl(select.value)),{signal});
  for(const key of ["definition","assumption","limit"] as const)q("#"+key).textContent=record[key];
  q("#term").textContent=record.title;
  const pictures=record.forms.map(([label,n])=>{
    const section=document.createElement("section");
    const title=document.createElement("p");title.className="eyebrow";title.textContent=label;
    section.append(title);q("#forms").append(section);
    const figure=notationView(section,n);
    figure.holder.classList.add("interactive");
    return figure;
  });
  const buttons=roles.map(p=>{
    const b=document.createElement("button");b.textContent=p.name;
    b.dataset["role"]=p.id;
    b.addEventListener("click",()=>choose(p.id),{signal});
    q("#roles").append(b);return b;
  });
  function choose(name:string){
    const r=roles.find(p=>p.id===name);
    if(!r)throw new LayoutGap("role","Choose one of this object's named roles.");
    buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset["role"]===name)));
    pictures.forEach(p=>p.focus(name));
    q("#detail").replaceChildren(r.meaning);
    if(r.component)q("#detail").append(" ",link("Open "+library.get(r.component).title.toLowerCase(),shelfUrl(r.component)));
    q("#visit").setAttribute("href",shelfUrl(id,name));
  }
  choose(params.get("role")??roles[0]!.id);
  q("#forms").addEventListener("click",event=>{
    for(const picture of pictures){
      const selected=picture.pick(event.target);
      if(selected){choose(selected);break;}
    }
  },{signal});
  for(const outgoing of [true,false]){
    const edges=outgoing?library.forward(id):library.uses(id);
    const host=q(outgoing?"#needs":"#uses");
    for(const e of edges){
      const other=library.get(outgoing?e.to:e.from);
      const label=e.kind==="requires"?(outgoing?"Learn first":"Needed by"):(outgoing?"Part":"Part of");
      const role=!outgoing&&e.kind==="component"?e.role:undefined;
      const p=document.createElement("p");
      const item=link(other.title,shelfUrl(other.id,role));
      p.append(label+" · ",item);
      if(e.kind==="requires")p.append(" · "+e.reason);
      host.append(p);
    }
    if(!edges.length&&(outgoing||!record.readings.length))host.textContent=outgoing?"No earlier entry is required here.":"No other entry uses this yet.";
  }
  for(const [label,href] of record.readings)q("#passages").append(link(label,href));
  q("#passages").hidden=!record.readings.length;
  q("pre").textContent=JSON.stringify(library.packet(id),null,2);
  return {dispose(){controller.abort();}};
}
