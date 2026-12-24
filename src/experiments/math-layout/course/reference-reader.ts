import { LayoutGap } from "../layout-values.ts";
import { referenceTable,type Selection } from "./reference-table.ts";
import { practiceUrl,type Reference } from "./reference.ts";

export type Context={
  host:HTMLElement;params:URLSearchParams;signal:AbortSignal;save:()=>void;focus:(role:string)=>void;
};
type Study={
  select:(row:string,pin:string)=>void; state:()=>Record<string,string>;
  pause?:()=>void;dispose?:()=>void;
};
export type Chapter={
  label:string;note:string;table:Reference;start:string;
  study:(context:Context)=>Study;
};

export function readTables(root:HTMLElement,view:string,chapters:readonly Chapter[]){
  root.innerHTML=`<section class="reference-reader">
    <div class="controls ref-controls">
      <select aria-label="Reference table" id="table"></select>
      <a href="#explore">Try the selected case ↓</a>
      <a id="permalink">Link to this reading</a>
    </div>
    <p class="note" id="premise"></p>
    <div id="comparisons"></div>
    <section class="line" id="explore"></section>
  </section>`;
  const q=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  const tab=root.querySelector("select")!,host=q("explore");
  const visited=new Map<string,URLSearchParams>();
  for(const c of chapters)tab.add(new Option(c.label,c.table.id));
  const params=new URLSearchParams(location.search);
  tab.value=params.get("table")??chapters[0]!.table.id;
  visited.set(tab.value,params);
  let stop:()=>void,pause:()=>void;
  function render(){
    const current=chapters.find(c=>c.table.id===tab.value);
    if(!current)throw new LayoutGap("table","Choose a listed table.");
    const key=current.table.id;
    const search=visited.get(key)??new URLSearchParams();
    const controller=new AbortController();
    q("premise").textContent=current.note;
    let selected:Selection={row:search.get("row")??current.start,pin:search.get("pin")??"",column:search.get("column")??"0"};
    let study:Study|undefined;
    function save(){
      if(!study)return;
      const state=new URLSearchParams({view,table:key,...selected,...study.state()});
      visited.set(key,state);
      q("permalink").setAttribute("href","?"+state+"#explore");
    }
    const table=referenceTable(q("comparisons"),current.table,selected,next=>{
      const changed=next.row!==selected.row||next.pin!==selected.pin;
      selected=next;
      if(changed)study?.select(next.row,next.pin);
      save();
    },id=>practiceUrl(key,id));
    selected=table.selection();
    host.replaceChildren();
    study=current.study({host,signal:controller.signal,params:search,save,focus:table.focus});
    study.select(selected.row,selected.pin);
    save();
    stop=()=>{controller.abort();table.dispose();study?.dispose?.();};
    pause=()=>study?.pause?.();
  }
  render();
  if(location.hash==="#explore")host.scrollIntoView();
  if(location.hash==="#row-explanation")q("row-explanation").scrollIntoView();
  tab.onchange=()=>{stop();render();};
  return {pause(){pause();},dispose(){stop();tab.onchange=null;}};
}
