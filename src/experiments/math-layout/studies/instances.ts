import {bindPoses} from "../course/piece-ink.ts";
import {svg} from "../night/dom.ts";
import {hitInput,type Specimen,type Method} from "./sharing.ts";
import type {Poses} from "./shared-proof.ts";

let next=0;
const titles={paths:"Retained paths",glyphs:"Shared glyphs",symbol:"Shared scene"};
const roles:Readonly<Record<string,string>>={
  "call.0":"the first input","call.1":"the second input","body.0":"the first sum","body.1":"the second sum",
  join:"the addition",outer:"the outside call",close:"the outside call",power:"the square"
};
type Place=(poses:Poses)=>void;

export function instances(host:HTMLElement,spec:Specimen,method:Method,n:number,fixed:Poses,report:(note:string)=>void){
  const start=performance.now();
  const prefix="study-"+(++next)+"-";
  const {drawing,entries,shapes,viewBox,bounds}=spec;
  const section=host.appendChild(document.createElement("section"));
  section.dataset["paint"]=method;
  const title=titles[method];
  section.appendChild(document.createElement("h2")).textContent=title;
  const sheet=svg(section,"svg",{width:0,height:0,"aria-hidden":"true",class:"store"});
  const defs=svg(sheet,"defs");
  const url=(id:string)=>"#"+prefix+id;
  if(method==="glyphs"){
    for(const {ordinal,d} of shapes.values())svg(defs,"path",{id:prefix+ordinal,d,fill:"currentColor"});
  }
  const clip=svg(defs,"clipPath",{id:prefix+"crop"});
  svg(clip,"rect",{...bounds,width:bounds.width/2});
  function layout(owner:SVGElement){
    return bindPoses(drawing.material,key=>{
      const {shape,variable,id}=entries.get(key)!;
      const common={"data-key":key,"data-shape":id,color:`var(${variable},currentColor)`};
      return method==="glyphs"?
        svg(owner,"use",{...common,href:url(String(shape.ordinal))}):
        svg(owner,"path",{...common,d:shape.d,fill:"currentColor"});
    });
  }
  const group=section.appendChild(document.createElement("div"));
  group.className="copies";
  const updaters:Place[]=[];
  const description=section.appendChild(document.createElement("p"));
  description.className="note";
  const hits=new Map<number,Path2D>();
  let ctx:CanvasRenderingContext2D|null=null;

  function stamp(frozen:boolean){
    const label=frozen?"fixed":"moving";
    if(method!=="symbol")return;
    const symbol=svg(defs,"symbol",{id:prefix+label,viewBox,overflow:"visible"});
    const paint=layout(symbol);
    if(frozen)paint(fixed);else updaters.push(paint);
  }
  stamp(false);stamp(true);
  let current:Poses=[],cropped=false;
  function instance(index:number){
    const frozen=index===n;
    const button=group.appendChild(document.createElement("button"));
    button.type="button";
    button.dataset["copy"]=String(index);
    const label=frozen?"Fixed copy":"Copy "+(index+1);
    const view=svg(button,"svg",{viewBox,"aria-hidden":"true"});
    const crop=svg(view,"g");
    if(method==="symbol")svg(crop,"use",{...bounds,href:url(frozen?"fixed":"moving")});
    else{
      const paint=layout(crop);
      if(frozen)paint(fixed);else updaters.push(paint);
    }
    const items=spec.entries;
    let key:string|undefined;
    const resting=frozen?fixed:undefined;
    const cut=()=>index===0&&cropped;
    const accessible=(at:number)=>{
      const sel=key&&items.get(key);
      const active=sel&&(resting??current).some(m=>m.key===key&&m.opacity>0);
      button.setAttribute("aria-label",title+". "+label+". "+spec.describe(frozen?.5:at)+
        (cut()?". Left half only":"")+(sel&&active?". Selected "+sel.mark.symbol+" in "+(roles[sel.part]??sel.part):""));
    };
    function select(next:string|undefined,say=true){
      if(key)view.style.removeProperty(items.get(key)!.variable);
      key=next;
      if(key){
        const entry=items.get(key)!;
        view.style.setProperty(entry.variable,index%2?"var(--relation)":"var(--accent)");
        button.dataset["selected"]=key;
        if(say)report(`${title}, ${label}. ${entry.mark.symbol} belongs to ${roles[entry.part]??entry.part}. Outline ${entry.id}.`);
      }else{
        delete button.dataset["selected"];
        if(say)report(title+", "+label+". Selection cleared.");
      }
      accessible(time??0);
    }
    button.onclick=event=>{
      const frame=resting??current;
      if(!event.detail){
        const shown=frame.filter(m=>m.opacity&&m.sx&&(!cut()||m.x<0));
        select(shown[shown.findIndex(m=>m.key===key)+1]?.key);
        return;
      }
      // A symbol's shadow tree does not expose a selectable path per
      // occurrence. Read one outer transform at the pointer event only.
      const transform=view.getScreenCTM();
      if(!transform)return;
      const pt=new DOMPoint(event.clientX,event.clientY).matrixTransform(transform.inverse());
      const choices=hitInput(spec,frame,pt.x,pt.y,cut(),(i,d,x,y)=>{
        ctx??=document.createElement("canvas").getContext("2d");
        if(!hits.has(i))hits.set(i,new Path2D(d));
        return ctx!.isPointInPath(hits.get(i)!,x,y);
      });
      if(choices.length>1){report("Two marks share that point. Use Enter to visit each one.");return;}
      select(choices[0]?.key);
    };
    return {view,button,crop,accessible,select,frozen};
  }

  let time:number|undefined;
  const copies=Array.from({length:n+1},(_,i)=>instance(i));
  const frozen=copies[n]!;
  frozen.accessible(.5);
  const nodes=section.querySelectorAll("path,use,symbol").length;
  description.textContent=`${nodes} drawing elements · ${n} linked · 1 fixed`;
  section.dataset["attach"]=String(performance.now()-start);
  function show(frame:Poses,p:number){
    if(time===p)return;
    const previous=time===undefined?undefined:spec.describe(time);
    current=frame;time=p;
    for(const paint of updaters)paint(frame);
    for(const copy of copies){
      if(copy.frozen)continue;
      if(previous!==spec.describe(p)||copy.button.hasAttribute("data-selected"))copy.accessible(p);
    }
  }
  function crop(value:boolean){
    cropped=value;
    const first=copies[0]!;
    if(value)first.crop.setAttribute("clip-path","url("+url("crop")+")");
    else first.crop.removeAttribute("clip-path");
    first.select(undefined,false);
  }
  return {show,crop,dispose(){
    for(const c of copies)c.button.onclick=null;
    ctx=null;hits.clear();section.remove();
  }};
}
