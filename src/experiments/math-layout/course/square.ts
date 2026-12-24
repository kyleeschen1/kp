import { number,svg } from "../night/dom.ts";
import { piecePlayer } from "./piece-player.ts";
import { landmarks,readingAt,squareProof,stages,valueAt } from "./complete-square.ts";
import "./square.css";

const X=(x:number)=>362+51*x,Y=(y:number)=>184-22*y;
const curve=(x:number)=>valueAt(stages[0]!.left,x);
const point=(x:number,y:number)=>X(x)+" "+Y(y);

export function mount(root:HTMLElement){
  root.innerHTML=`<div class="complete-square">
    <div class="controls panel">
      <span>Follow</span><div id="landmarks" class="controls"></div><a id="resume">Link to this point</a>
    </div>
    <div class="pairing">
      <section id="steps"></section>
      <figure class="panel">
        <h2>Left side minus right side</h2><div id="plot"></div>
        <figcaption><p id="position"></p><p id="sides" class="note"></p><p id="reason"></p></figcaption>
      </figure>
    </div>
  </div>`;
  const q=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const controller=new AbortController(),signal=controller.signal;
  const params=new URLSearchParams(location.search);
  let focus=params.get("point")??"vertex";
  const plot=svg(q("#plot"),"svg",{viewBox:"0 0 424 312",role:"img"});
  const label=(x:number,y:number,text:string)=>svg(plot,"text",{x,y,"text-anchor":"middle"},text);
  svg(plot,"path",{class:"axes",d:`M18 ${Y(0)}H405M${X(0)} 12V294`});
  label(413,Y(0)+5,"x");
  for(const x of [-6,-5,-4,-3,-2,-1,0]){
    svg(plot,"path",{class:"axes",d:`M${X(x)} ${Y(0)-4}v8`});
    const offset=x===-5?12:x===-1?-12:x===0?11:0;
    label(X(x)+offset,Y(0)+(x===-5||x===-1||x===-3?-14:24),number(x));
  }
  for(const y of [5,-4]){
    svg(plot,"path",{class:"axes",d:`M${X(0)-4} ${Y(y)}h8`});
    label(X(0)+23,Y(y)+6,number(y));
  }
  const guide=svg(plot,"path",{class:"guide"});
  const radius=svg(plot,"path",{class:"reach"});
  const left=-6.25,right=.25,mid=(left+right)/2;
  // A quadratic Bézier with a control ordinate chosen from the midpoint
  // interpolates this polynomial exactly over the plotted interval.
  const control=2*curve(mid)-(curve(left)+curve(right))/2;
  svg(plot,"path",{class:"curve",d:`M${point(left,curve(left))}Q${point(mid,control)} ${point(right,curve(right))}`});
  const dots=landmarks.map(item=>{
    const button=document.createElement("button");button.textContent=item.name;
    q("#landmarks").append(button);
    const g=svg(plot,"g",{"data-point":item.id,transform:`translate(${point(item.x,curve(item.x))})`});
    svg(g,"circle",{r:16,fill:"transparent"});
    const dot=svg(g,"circle",{r:5,class:"dot"});
    function select(){clock.pause();focus=item.id;paint(clock.position());}
    for(const target of [button,g])target.addEventListener("click",select,{signal});
    return {item,button,dot};
  });
  let prior="";
  const tracks=new Map<SVGPathElement,string>();
  function paint(p:number){
    const {point:site,index,name,left,right,height,radius:r}=readingAt(p,focus);
    radius.setAttribute("d",`M${point(-3-r,0)}H${X(-3+r)}`);
    radius.setAttribute("visibility",r?"visible":"hidden");
    q("#resume").setAttribute("href","?"+new URLSearchParams({view:"square",point:focus,at:String(Math.round(1000*p))}));
    if(prior===focus+index)return;
    prior=focus+index;
    if(!tracks.size)for(const path of root.querySelectorAll<SVGPathElement>(".proof-ink path[data-part]"))
      tracks.set(path,path.dataset["part"]!);
    const roles:readonly string[]=site.terms;
    for(const [path,part] of tracks)path.classList.toggle("linked",roles.includes(part));
    for(const {button,dot,item} of dots){
      const selected=site.id===item.id;
      button.setAttribute("aria-pressed",String(selected));
      dot.classList.toggle("linked",selected);dot.setAttribute("r",selected?"7":"5");
    }
    const coordinate=`(${number(site.x)}, ${number(height)})`;
    q("#position").textContent=site.name+" · "+coordinate;
    q("#sides").textContent=`At “${name}” · left ${number(left)}, right ${number(right)}, difference ${number(height)}`;
    q("#reason").textContent=site.message;
    plot.setAttribute("aria-label","The same parabola with roots −5 and −1. "+site.name+" "+coordinate);
    guide.setAttribute("d",`M${point(site.x,0)}V${Y(height)}H${X(0)}`);
  }
  const clock=piecePlayer(q("#steps"),squareProof,{sample:paint});
  return {pause:clock.pause,dispose(){controller.abort();clock.dispose();}};
}
