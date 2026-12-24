import {svg} from "./dom.ts";
import {array,frame,input,suffix,tree,type Token,type View} from "./heap-trace.ts";
import {timeline} from "./timeline.ts";
import "./heap.css";

const labels=["Heap","Swap","Shrink","Pair","Root","Sift"];
const notes=[
  "9 is at the root. Each parent is at least as large as its children.",
  "The root and the last item trade places. Heap order is temporarily broken.",
  "Fix 9 in the output. Only the first four positions take part in the sift.",
  "Compare the two children. 8 is larger than 5.",
  "Compare the larger child with the root. 8 must move above 3.",
  "8 and 3 exchange places. The 3 is now a leaf, so this sift is complete."
];
const move=(p:{x:number;y:number})=>`translate(${p.x} ${p.y})`;

function slots(art:SVGSVGElement,view:View){
  if(view==="array"){
    const wells=array.map(({x,y},i)=>{
      const well=svg(art,"rect",{class:"well",x:x-42,y:y-42,width:84,height:84,rx:10});
      svg(art,"text",{class:"index-label",x,y:239},String(i));
      return well;
    });
    const output=svg(art,"path",{class:"heap-limit",d:"M407 62V166"});
    return (n:number)=>{
      wells.forEach((w,i)=>w.classList.toggle("out",i>=n));
      output.setAttribute("visibility",n===5?"hidden":"visible");
    };
  }
  const edges=tree.slice(1).map(({x,y},i)=>{
    const a=tree[Math.floor(i/2)]!;
    return svg(art,"line",{x1:a.x,y1:a.y,x2:x,y2:y,class:"branch","data-child":i+1});
  });
  const wells=tree.map(({x,y})=>svg(art,"circle",{class:"well",cx:x,cy:y,r:30}));
  const out=svg(art,"g",{class:"heap-output"});
  svg(out,"rect",{class:"well out",x:suffix.x-55,y:suffix.y-37,width:110,height:74,rx:10});
  svg(out,"text",{x:suffix.x,y:suffix.y-48,class:"index-label"},"Output");
  return (n:number)=>{
    edges.forEach((node,i)=>node.setAttribute("visibility",i+1>=n?"hidden":"visible"));
    wells.forEach((node,i)=>node.setAttribute("visibility",i>=n?"hidden":"visible"));
    out.setAttribute("visibility",n===5?"hidden":"visible");
  };
}

export function board(host:HTMLElement,view:View,pick:(item:Token)=>void){
  const art=svg(host,"svg",{viewBox:view==="tree"?"0 0 520 317":"0 0 520 256",role:"group",
    "aria-label":view==="tree"?"Tree and extracted output":"Array with zero-based indices"});
  const show=slots(art,view);
  const items=input.map(token=>{
    const node=svg(art,"g",{role:"button",tabindex:0,class:"token","data-item":token.id});
    svg(node,"circle",{r:26});
    svg(node,"path",{class:"selection",d:"M-32 0 A32 32 0 1 0 32 0 A32 32 0 1 0 -32 0"});
    svg(node,"text",{y:10},String(token.value));
    node.onclick=()=>pick(token);
    node.onkeydown=e=>{
      if(e.key!==" "&&e.key!=="Enter")return;
      e.preventDefault();
      pick(token);
    };
    return {token,node};
  });
  return (step:ReturnType<typeof frame>,choice:Token)=>{
    show(step.state.active);
    items.forEach(({token,node})=>{
      const pose=step.placement(view,token);
      node.setAttribute("transform",move(pose));
      node.setAttribute("aria-pressed",String(token===choice));
      const slot=pose.before===pose.after?"at index "+pose.before:"from index "+pose.before+" to "+pose.after;
      node.setAttribute("aria-label",token.value+" "+slot+(pose.output?", fixed output":""));
      node.classList.toggle("out",pose.output);
      node.classList.toggle("compared",pose.comparing);
    });
  };
}

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel heap">
    <div class="pairing">
      <figure class="tree"><figcaption class="eyebrow">Active tree</figcaption></figure>
      <figure class="array"><figcaption class="eyebrow">Array · positions start at 0</figcaption></figure>
    </div>
    <div class="indicators line"><p id="chosen"></p><p id="active"></p><p id="comparisons"></p></div>
    <div class="scrub"></div>
    <p class="line note">The double outline follows your selection. Dashes mark the pair at a comparison.
      The vertical rule separates the active prefix from the sorted suffix. The count includes only comparisons between values.</p>
    <details><summary>How does an array encode this tree?</summary>
      <p>At position i, look for children at 2i + 1 and 2i + 2. Keep only indices below the active count.
        After 9 leaves, the item at index 1 has just one child, at index 3.</p>
    </details></section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  let selected=input[4]!;
  function pick(token:Token){
    player.pause();
    selected=token;
    paint(player.position());
  }
  const treeView=board(at(".tree"),"tree",pick),arrayView=board(at(".array"),"array",pick);
  function paint(p:number){
    const step=frame(p),{state}=step;
    treeView(step,selected);
    arrayView(step,selected);
    const {before,after,output}=step.placement("array",selected);
    at("#chosen").textContent="Following "+selected.value+" · index "+before+(before===after?"":" → "+after)+(output?" · output":"");
    at("#active").textContent=state.active+" active   ·   "+(input.length-state.active)+" fixed";
    at("#comparisons").textContent="Value comparisons   "+state.count;
  }
  const player=timeline(at(".scrub"),{id:"heap",durationMs:10800,label:"One max-heap extraction",
    stops:labels,paint,reading:b=>b>0&&b<1?"Swap the largest value with the last one.":
      b>4&&b<5?"Trade 3 with 8. Stop when 3 reaches a leaf.":notes[Math.ceil(b)]!});
  return {pause:player.pause,dispose(){player.dispose();root.replaceChildren();}};
}
