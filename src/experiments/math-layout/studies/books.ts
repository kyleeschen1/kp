import {type Notation} from "../cases.ts";
import {frac,row} from "../course/catalog.ts";
import {notationView} from "../course/notation-view.ts";
import {objectUrl} from "./inventory.ts";
import {applications,backlinks,bookUrl,compatibility,complete,near,opening,passage,readAt,reason,reference,roles,
  type Address,type Passage} from "./square-links.ts";
import "./books.css";

type Visit={address:Address;id:number;parent?:Visit;focus?:string;value?:string;response?:string};
const names={linear:"Linear coefficient",constant:"Constant"};
const heading=(p:Passage)=>p.name+" · "+p.label;
const where=(v:Visit)=>"#"+v.id+" · "+passage(v.address.edition).name+" · "+v.address.edition+
  (v.address.show==="reason"?" · Why":"")+" · "+names[v.address.role];

const markup=`<section class="editions panel">
  <div class="controls" id="places"></div>
  <div class="line controls"><h2 id="book"></h2><span id="edition" class="note"></span>
    <a id="address">Link to this reading</a></div>
  <p class="lead" id="question"></p>
  <div class="controls" id="roles"></div>
  <div id="read"></div>
  <p id="explanation"></p><div class="controls" id="links"></div>
  <div class="line">
    <h3 id="cross"></h3><p class="note" id="note"></p><div class="controls" id="routes"></div>
  </div>
  <details id="bounds" class="line"><summary>Which applications can use this reason?</summary></details>
  <div class="line">
    <div class="controls" id="return"></div>
    <details id="history"><summary></summary>
      <p class="note">The link saves the reading. These visits stay in this open page.</p>
      <ol></ol>
    </details>
  </div>
</section>`;

function link(host:Element,text:string,href:string){
  const a=host.appendChild(document.createElement("a"));
  a.textContent=text;a.href=href;
  return a;
}
function formula(host:HTMLElement,n:Notation){
  const picture=notationView(host,n);
  picture.view.style.maxWidth="100%";
  return picture;
}
function useIntegral(host:HTMLElement,p:Passage){
  const sign:Notation={operator:"int"};
  const {original,result}=complete(p);
  const integrand=(q:Notation)=>row(sign,frac("1",q),{space:"thin"},"dt");
  const strip=host.appendChild(document.createElement("div"));
  strip.className="pairing expressions";
  const pictures=[formula(strip,integrand(original)),formula(strip,integrand(result))];
  formula(host,row(frac("1","2"),{fn:"arctan"},{parentheses:frac("t+1","2")},"+C"));
  return pictures;
}
function useTable(host:HTMLElement,p:Passage){
  const table=host.appendChild(document.createElement("table"));
  table.innerHTML=`<thead><tr><th>Quadratic</th><th>Shift</th><th>Outside</th></tr></thead>`;
  const body=table.createTBody();
  return [p,{...p,c:p.c+1},{...p,b:p.b+2}].map((example,i)=>{
    const line=body.insertRow(),{h,outside,original}=complete(example);
    if(!i)line.setAttribute("aria-current","true");
    const picture=formula(line.insertCell(),original);
    line.insertCell().textContent=String(h);
    line.insertCell().textContent=String(outside);
    return picture;
  });
}
function ask(host:HTMLElement,v:Visit,p:Passage){
  const {original,grouped,outside}=complete(p);
  const picture=formula(host,row(original,"=",grouped,"+", "⋯"));
  const form=host.appendChild(document.createElement("form"));
  form.innerHTML=`<label>Outside number <input maxlength="8" autocomplete="off"></label>
    <button>Check</button><p role="status"></p>`;
  const field=form.querySelector("input")!,report=form.querySelector("p")!;
  field.value=v.value??"";report.textContent=v.response??"";
  field.oninput=()=>{v.value=field.value;delete v.response;report.textContent="";};
  form.onsubmit=e=>{
    e.preventDefault();
    const s=field.value.trim().replace("−","-");
    v.response=!/^[+-]?\d+$/.test(s)?"Give a signed integer.":Number(s)===outside?
      "That restores the original constant. "+reference(p).claim:"Expand the square. What constant does it already supply?";
    report.textContent=v.response;
  };
  return [picture];
}
function written(host:HTMLElement,p:Passage,v:Visit){
  if(p.use==="problem")return ask(host,v,p);
  if(p.use==="integral")return useIntegral(host,p);
  if(p.use==="table")return useTable(host,p);
  const {forms}=complete(p);
  const strip=host.appendChild(document.createElement("div"));
  strip.className="expressions";
  return forms.map(([label,n])=>{
    const section=strip.appendChild(document.createElement("section"));
    section.appendChild(document.createElement("h3")).textContent=label;
    return formula(section,p.use==="roots"?row(n,"=0"):n);
  });
}
function general(host:HTMLElement,p:Passage){
  host.appendChild(document.createElement("p")).textContent=reason.definition;
  const strip=host.appendChild(document.createElement("div"));
  strip.className="pairing expressions";
  const pictures=reason.forms.map(([,n])=>formula(strip,n));
  host.appendChild(document.createElement("p")).textContent=reason.assumption;
  host.appendChild(document.createElement("p")).textContent="Here x is written "+p.variable+
    ", b = "+p.b+" and c = "+p.c+".";
  const {original,result}=complete(p);
  const applied=host.appendChild(document.createElement("div"));
  applied.className="pairing expressions";
  return [...pictures,formula(applied,original),formula(applied,result)];
}

export function mount(root:HTMLElement){
  const controller=new AbortController(),{signal}=controller;
  const visits=new Map<number,Visit>();
  function create(address:Address,parent?:Visit):Visit{
    const item={address,id:visits.size+1,...parent?{parent}:{}};
    visits.set(item.id,item);
    return item;
  }
  let current=create(opening(new URLSearchParams(location.search)));
  function save(push:boolean){
    const state={bookVisit:current.id};
    if(push)history.pushState(state,"",bookUrl(current.address));
    else history.replaceState(state,"",bookUrl(current.address));
  }
  function show(v:Visit,focus=false){
    const {address}=v,why=address.show==="reason";
    const p=passage(address.edition);
    root.innerHTML=markup;
    const get=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
    let index=0;
    function route(host:HTMLElement,label:string,to:Address){
      const a=link(host,label,bookUrl(to));
      const id="route-"+index++;
      a.id=id;
      a.onclick=event=>{
        if(event.button||event.ctrlKey||event.shiftKey||event.altKey||event.metaKey||signal.aborted)return;
        event.preventDefault();
        // A visit is distinct even when its address repeats. Only a
        // validated local address goes in the URL, never a learner answer.
        v.focus=id;
        current=create(to,v);save(true);show(current,true);
      };
      return a;
    }
    const destination=(to:string)=>readAt(to,address.role,"passage",address.revision);
    for(const e of backlinks(address.revision)){
      const other=passage(e.from);
      if(typeof other.use!=="string"||other.edition==="roots.1")continue;
      const a=route(get("places"),other.name,destination(e.from));
      if(other===p&&!why)a.setAttribute("aria-current","page");
    }
    const title=get("book");
    title.textContent=why?"Why the same square works":heading(p);title.tabIndex=-1;
    get("edition").textContent=p.edition+" · "+reason.id+" @ "+reason.revision;
    get("address").setAttribute("href",bookUrl(address));
    get("question").textContent=why?"Which part comes from the middle term and which part comes from the constant?":p.question;
    const pictures=why?general(get("read"),p):written(get("read"),p,v);
    const {h,lift,outside}=complete(p);
    const explanation=why?address.role==="linear"?
      "The two cross terms are each "+(h===1?"":h)+p.variable+". Together they recover the coefficient "+p.b+
        ". Squaring the shift also contributes "+lift+", so subtract it from the outside term.":
      "Keep "+p.c+" and subtract "+lift+" for the square you just supplied. The outside number is "+outside+".":
      p.use==="problem"?"Work it out or open the reason to see the correction.":reference(p).claim;
    get("explanation").textContent=explanation;
    for(const role of roles){
      const b=get("roles").appendChild(document.createElement("button"));
      b.textContent=names[role];b.dataset["role"]=role;
      b.setAttribute("aria-pressed",String(role===address.role));
      b.onclick=()=>{
        if(signal.aborted||current!==v)return;
        v.address=readAt(p.edition,role,address.show,address.revision);
        save(false);show(v);
        root.querySelector<HTMLButtonElement>('[data-role="'+role+'"]')!.focus();
      };
    }
    for(const picture of pictures){
      picture.focus(address.role);
      picture.holder.classList.add("interactive");
      picture.view.onclick=e=>{
        const role=picture.pick(e.target);
        if(role&&roles.some(r=>r===role))root.querySelector<HTMLButtonElement>('[data-role="'+role+'"]')!.click();
      };
    }
    const links=get("links");
    const back=v.parent?.address;
    const source=why&&back?.edition===p.edition&&back.show==="passage"?back:undefined;
    const jump=route(links,why?"Return to this passage":"Why does this work?",
      source??readAt(p.edition,address.role,why?"passage":"reason",address.revision));
    jump.className="why";
    if(source)jump.onclick=event=>{
      if(event.button||event.ctrlKey||event.shiftKey||event.altKey||event.metaKey||signal.aborted)return;
      event.preventDefault();
      if(current===v)history.back();
    };
    if(p.older)route(links,"Open first edition",destination(p.older));
    if(p.edition==="roots.1")route(links,"Open revised edition",destination("roots.2"));
    if(p.edition==="roots.2")link(links,"Play the quadratic","?view=square&at=375");
    if(p.use==="integral")link(links,"Follow the remaining term","?view=tables&b=3&at=800");
    if(why)link(links,"Find this object",objectUrl(reason.id,address.role));
    get("cross").textContent="Where the same reason applies";
    get("note").textContent="Carry the selected role across readings. Each book supplies its own letter and numbers.";
    for(const edge of backlinks(address.revision)){
      if(edge.from===p.edition)continue;
      const other=passage(edge.from);
      if(typeof other.use==="string")route(get("routes"),heading(other),destination(other.edition));
    }
    const bounds=get("bounds");
    for(const [i,application] of applications.entries()){
      const line=bounds.appendChild(document.createElement("p"));
      route(line,application.name,destination(application.edition));
      line.append(" · ",reference(application).claim);
      const invalid=compatibility({...application,use:near[i]!});
      if(invalid.kind==="gap")line.appendChild(document.createElement("span")).textContent="Limit · "+invalid.message;
    }
    const past=v.parent;
    if(past){
      const b=get("return").appendChild(document.createElement("button"));
      b.textContent="Back to "+where(past);
      b.onclick=()=>{if(current===v&&!signal.aborted)history.back();};
    }
    const trail=get("history");
    trail.querySelector("summary")!.textContent="Visit "+v.id+" · "+visits.size+" recorded on this page";
    for(const seen of visits.values()){
      const line=trail.querySelector("ol")!.appendChild(document.createElement("li"));
      if(seen===v)line.textContent=where(seen);
      else route(line,where(seen),seen.address);
    }
    if(focus){
      const restored=v.focus?root.querySelector<HTMLElement>("#"+v.focus):null;
      if(restored?.closest("details"))restored.closest("details")!.open=true;
      (restored??title).focus();
    }
  }
  window.addEventListener("popstate",e=>{
    const address=opening(new URLSearchParams(location.search));
    const saved=visits.get(e.state?.bookVisit);
    current=saved&&bookUrl(saved.address)===bookUrl(address)?saved:create(address);
    show(current,true);
  },{signal});
  save(false);show(current);
  return {dispose(){controller.abort();visits.clear();root.replaceChildren();}};
}
