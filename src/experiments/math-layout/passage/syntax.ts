import {validateCorrespondenceMap,checkCorrespondenceMapRewindLaw,projectCorrespondenceMapForPlayback,
  type CorrespondenceMap} from "../../../semantic/correspondence.ts";
import {orders,patterns} from "../course/composition.ts";
import {ink,type Piece,type Bounds} from "../face/box.ts";
import {typeset} from "../face/typeset.ts";
import {LayoutGap} from "../layout-values.ts";
import type {workingPlan} from "./working.ts";

export type Sheet="f"|"g"|0|1|2;
export type Surface={sheet:Sheet}|{sheet:"work";p:number};
export type Address={revision:string;surface:Surface;key:string;source:string};
type Entry={mark:Piece;alpha:number;part:string};
export type Choice={kind:"symbol"|"operation";key:string;part:string;name:string;symbol:string;
  source:string;targets:string[];box:Bounds;site:number;first:boolean};
const {sites,proof}=orders.fg;
const source="composition.input";
const branch=(site:number)=>"argument."+sites[site]!.at.start;
const branchMap:CorrespondenceMap={id:proof.id+".input",records:[
  {id:"input",relation:"fan-out",sourceSelectorIds:[source],targetSelectorIds:sites.map((_,i)=>branch(i)),
    summary:"One expression fills both occurrences of t in f."}
]};
const backward=projectCorrespondenceMapForPlayback(branchMap,"backward")[0]!;
const definition=(id:string)=>"definition."+id;
function sheetId(s:Sheet|"work"){return "composition."+s;}
const names:Readonly<Record<string,string>>={"(":"Open parenthesis",")":"Close parenthesis","=":"Equals",
  "+":"Plus","2":"Exponent 2","1":"One"};
function group(part:string){return sites.findIndex(s=>s.call===part||s.body===part);}
function symbolChoice({mark,part}:Entry,first:boolean,s:Sheet|"work"):Choice{
  const site=group(part),symbol=mark.symbol;
  const key=mark.occurrence;
  const suffix=site!==-1&&!first?site===0?" · first use":" · second use":
    (symbol==="("||symbol===")")&&(part==="outer"||part==="close"||site!==-1)?" · "+(site<0?"f":"g"):"";
  const origin=site!==-1?backward.toSelectorIds[0]!:definition(s==="g"?"g":"f");
  return {kind:"symbol",key,name:(Object.hasOwn(names,symbol)?names[symbol]:symbol)+suffix,part,symbol,
    targets:[key],source:origin,site,first,box:ink(mark)};
}

function implicit(letters:Choice[],first:boolean){
  const results:Choice[]=[];
  function op(head:Choice,next:Choice,name:string,part:string,targets:Choice[]){
    const left=head.box.right,right=next.box.left;
    results.push({kind:"operation",key:"between/"+head.key+"/"+next.key,
      name,part,symbol:head.symbol,targets:targets.map(t=>t.key),source:head.source,
      site:head.site,first,box:{left:Math.min(left,right),right:Math.max(left,right),
        top:Math.min(head.box.top,next.box.top),bottom:Math.max(head.box.bottom,next.box.bottom)}});
  }
  for(const head of letters){
    const {part,site,symbol}=head;
    const same=letters.filter(c=>c.part===part);
    if(symbol==="g"||symbol==="f"){
      const open=same.find(c=>c.symbol==="(");
      if(!open)continue;
      const scope=part==="outer"?letters:site<0?same.slice(0,4):same;
      const name=part==="outer"?"Apply f to g(x)":site<0?symbol+" as a function of t":
        "Apply g to x"+(first?"":site===0?" · first use":" · second use");
      op(head,open,name,"apply",scope);
    }
    if(part==="power"){
      const base=letters.filter(c=>c.site===0);
      const end=base.find(c=>c.symbol===")");
      if(end)op(end,head,"Square the entire first input","square",[...base,head]);
    }
  }
  return results;
}

export function syntaxModel(plan:ReturnType<typeof workingPlan>,revision="composition.fg.1"){
  if(sites.length!==2||sites[0]!.source!==sites[1]!.source||proof.moves[0]?.copy?.[sites[1]!.call]!==sites[0]!.call||
      validateCorrespondenceMap(branchMap).length||checkCorrespondenceMapRewindLaw(branchMap).length||!revision.trim())
    throw new LayoutGap("composition","Check the two input sites, their common origin and revision.");
  const definitions=patterns.map(n=>typeset(n));
  function read(surface:Surface){
    const {sheet:s}=surface;
    let entries:Entry[],width:number,rise:number,depth:number;
    if(s==="work"){
      const poses=plan.sample(surface.p);
      ({width,rise,depth}=plan);
      entries=poses.filter(p=>p.opacity>0&&p.sy>0).map(p=>{
        const slot=plan.material.get(p.key);
        if(!slot||slot.mark.kind!=="glyph"||p.sx!==p.sy)
          throw new LayoutGap(p.key,"Inspect a retained letter of this composition.");
        return {mark:{...slot.mark,x:p.x,y:p.y,size:p.sy},part:slot.part,alpha:p.opacity};
      });
    }else{
      const isRule=s==="f"||s==="g";
      const box=isRule?definitions[s==="f"?0:1]!:plan.states[s]!.box;
      ({width,rise,depth}=box);
      entries=box.marks.map(mark=>({mark,alpha:1,part:isRule?definition(s):mark.roles[0]!}));
    }
    const first=!entries.some(e=>group(e.part)===1);
    const letters=entries.map(e=>symbolChoice(e,first,s));
    if(s==="f"||s==="g"){
      // A parameter in the signature introduces a name. A use in
      // the body is a distinct occurrence of that same local name.
      let count=0;
      for(const token of letters)if(token.symbol==="t"){
        token.name=["t · parameter","t · first use","t · second use"][count++]!;
      }
    }
    const operations=implicit(letters,first);
    const choices=letters.concat(operations);
    if(new Set(choices.map(c=>c.key)).size!==choices.length)
      throw new LayoutGap(sheetId(s),"Each choice needs a distinct occurrence.");
    const label=s==="work"?"Working copy":s==="f"||s==="g"?"Definition of "+s:proof.steps[s]!.name;
    return {surface,entries,letters,operations,choices,width,rise,depth,left:s==="work"?-width/2:0,label};
  }
  function locate(a:Address){
    if(a.revision!==revision)throw new LayoutGap("revision","Reopen the original revision of this reading.");
    const scene=read(a.surface);
    const selected=scene.choices.filter(c=>c.key===a.key&&c.source===a.source);
    if(selected.length!==1)throw new LayoutGap(a.key,"The occurrence is absent or ambiguous at this point.");
    return {scene,choice:selected[0]!};
  }
  function save(surface:Surface,c:Choice){
    const a={revision,surface,key:c.key,source:c.source};
    locate(a);
    return a;
  }
  function origin(c:Choice){
    if(c.site<0)return c.source;
    if(!backward.fromSelectorIds.includes(branch(c.site))||c.source!==backward.toSelectorIds[0])
      throw new LayoutGap(c.key,"Trace this occurrence through its own branch.");
    return c.source;
  }
  return {read,save,locate,origin,revision};
}
export type Scene=ReturnType<ReturnType<typeof syntaxModel>["read"]>;

export function pickHere(scene:Scene,x:number,y:number){
  if(![x,y].every(Number.isFinite))throw new LayoutGap("point","Choose a location on the expression.");
  const gap=({box:b}:Choice)=>Math.hypot(Math.max(0,b.left-x,x-b.right),Math.max(0,b.top-y,y-b.bottom));
  const hits=scene.letters.filter(c=>gap(c)===0);
  const between=scene.operations.filter(c=>gap(c)===0);
  const possible=hits.length?hits:between.length?between:
    scene.letters.filter(c=>gap(c)<=Math.min(.24,...scene.letters.map(v=>gap(v)+.045)));
  if(!possible.length)return {kind:"miss"} as const;
  if(possible.length>1)return {kind:"ambiguous",choices:possible} as const;
  return {kind:"hit",choice:possible[0]!} as const;
}
