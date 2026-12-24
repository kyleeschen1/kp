import { button,number,svg } from "./dom.ts";
import { expansion,quadratic,sampleGraphs,stationary,trace,tracePoints,type Experiment } from "./parabolas.ts";
import { timeline } from "./timeline.ts";
import "./quadratic.css";

type Curve=ReturnType<typeof quadratic>;
const sign=(v:number)=>v<0?" − "+number(-v,6):" + "+number(v,6);
const formula=({h,k}:Curve)=>(h?"(x"+sign(-h)+")²":"x²")+(k?sign(k):"");
const expanded=({linear:b,intercept:c}:Curve)=>"x²"+(b===-1?" − x":b?sign(b)+"x":"")+(c?sign(c):"");
const point=(x:number,y:number)=>"("+number(x,3)+", "+number(y,3)+")";
function plot(parent:HTMLElement,id:string){
  const [[xmin,xmax],[ymin,ymax]]=[trace.context.xDomain,trace.context.yDomain] as const;
  const X=(x:number)=>30+46*(x-xmin),Y=(y:number)=>20+46*(ymax-y);
  const art=svg(parent,"svg",{viewBox:"0 0 428 322",role:"img"});
  const mask="clip-"+id;
  svg(svg(svg(art,"defs"),"clipPath",{id:mask}),"rect",{x:X(xmin),y:Y(ymax),width:X(xmax)-X(xmin),height:Y(ymin)-Y(ymax)});
  for(let x:number=xmin;x<=xmax;x++){
    svg(art,"line",{x1:X(x),x2:X(x),y1:Y(ymin),y2:Y(ymax),class:x===0?"axis":"grid"});
    svg(art,"text",{x:X(x),y:316},number(x));
  }
  for(let y:number=ymin;y<=ymax;y++){
    svg(art,"line",{x1:X(xmin),x2:X(xmax),y1:Y(y),y2:Y(y),class:y===0?"axis":"grid"});
    if(y>0)svg(art,"text",{x:13,y:Y(y)+5},String(y));
  }
  svg(art,"text",{x:X(xmax)+16,y:Y(0)+4},"x");
  svg(art,"text",{x:X(0),y:13},"y");
  const artboard=svg(art,"g",{"clip-path":"url(#"+mask+")"});
  const path=(curve:Curve)=>{
    // The quadratic Bézier control is the intersection of the two
    // endpoint tangents, so the clipped arc represents the exact parabola.
    const tangent=(xmin-curve.h)*(xmax-curve.h)+curve.k;
    return `M${X(xmin)} ${Y(curve.at(xmin))} Q${X((xmin+xmax)/2)} ${Y(tangent)} ${X(xmax)} ${Y(curve.at(xmax))}`;
  };
  if(id==="moving")svg(artboard,"path",{class:"original",d:path(quadratic(0,0))});
  const active=svg(artboard,"path",{class:"curve"});
  const dots=tracePoints.map(()=>svg(artboard,"circle",{r:4.5}));
  return (curve:Curve,points:{id:string;x:number;y:number}[],index:number)=>{
    active.setAttribute("d",path(curve));
    dots.forEach((dot,i)=>{
      const p=points[i]!;
      dot.setAttribute("cx",String(X(p.x)));dot.setAttribute("cy",String(Y(p.y)));
      dot.setAttribute("class",index===i?"chosen":"sample");dot.setAttribute("r",index===i?"7":"4.5");
      dot.dataset["point"]=p.id;
    });
    const selected=points[index]!;
    art.setAttribute("aria-label","Vertex "+point(curve.h,curve.k)+". Selected point "+point(selected.x,selected.y)+".");
    return point(selected.x,selected.y);
  };
}

export function mount(root:HTMLElement) {
  root.innerHTML=`<div class="parabolas">
    <div id="example" class="controls"><span>Move the second graph</span></div>
    <div class="pairing">
      <section class="panel fixed">
        <p class="eyebrow">Rewrite · Same function</p>
        <figure></figure>
        <div class="forms"></div>
        <p class="note"></p></section>
      <section class="panel moving">
        <p class="eyebrow">Translate · New function</p>
        <figure></figure>
        <div class="forms"><span class="note">Start with y = x²</span><span class="current"></span><span></span></div>
        <p class="note"></p></section>
    </div>
    <div class="scrub"></div>
    <div class="controls line" id="point"><span>Follow a point</span></div>
    <p id="meaning" class="note"></p>
    </div>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const fixed=plot(at(".fixed figure"),"fixed"),moving=plot(at(".moving figure"),"moving");
  const points=tracePoints.map(({a})=>({x:a.parameter-1,y:a.y,id:"fixed."+a.parameter}));
  const labels=expansion.map(({label})=>{
    const item=document.createElement("span");
    item.textContent="y = "+label;
    at(".fixed .forms").append(item);
    return item;
  });
  let current=1,example:Experiment="trace";
  const select=tracePoints.map(({a},i)=>button(at("#point"),a.parameter<0?"One left":a.parameter>0?
    "One right":"Vertex",()=>{current=i;refresh();}));
  const modes=(["trace","table"] as const).map(k=>button(at("#example"),k==="trace"?"Right 2":"Right 3, then up 2",
    ()=>{example=k;refresh();}));
  function paint(p:number){
    const view=sampleGraphs(example,p);
    const {shifted}=view;
    const a=fixed(stationary,points,current),b=moving(shifted,view.points,current);
    at(".moving").dataset["source"]=view.source;
    labels.forEach((label,i)=>label.classList.toggle("current",i===view.step));
    at(".moving .current").textContent="y = "+formula(shifted);
    at(".moving .forms span:last-child").textContent="y = "+expanded(shifted);
    at(".fixed p.note").textContent="Follow "+a+". At x = 0, y stays "+number(view.expression.read({x:0}))+".";
    at(".moving p.note").textContent="Follow "+point(tracePoints[current]!.a.x,tracePoints[current]!.a.y)+" → "+b+
      ". At x = 0, y = "+number(shifted.intercept,6)+".";
    at("#meaning").textContent="The square is zero when x equals the horizontal shift. "+
      (example==="trace"?"KP’s horizontal translation tracks the same three points. The dashed curve is the original.":
      "This separate example first changes the input by 3, then adds 2 to every output. The dashed curve is the original.");
  }
  function options(){
    select.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===current)));
    modes.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===(example==="trace"?0:1))));
  }
  options();
  const player=timeline(at(".scrub"),{id:"quadratic",label:"Compare expansion with translation",
    durationMs:5400,stops:["Start","Multiply","Collect"],paint,
    reading:b=>b<.5?"The starting vertices differ.":b<1.5?"Two copies of x in the middle.":"Only the second vertex moved."});
  function refresh(){player.pause();options();paint(player.position());}
  return {pause:player.pause,dispose(){player.dispose();root.replaceChildren();}};
}
