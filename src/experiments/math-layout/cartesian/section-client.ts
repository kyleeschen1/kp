import {createSaddleProjection} from "../../../animation-player/geometry.ts";
import {createSaddleRenderer,type RGB,type SaddleColors,type SaddleRenderer} from "../../../animation-player/gpu.ts";
import {createSectionPlayback,type SectionPlaybackSnapshot} from "../../../animation-player/section-playback.ts";
import {describeSaddleSection,initialSectionView,sectionGeometry} from "../../../animation-player/section-source.ts";
import {sectionGraph} from "../../../animation-player/section-projection.ts";
import {projectGraphPoints3DToWebGLScreen} from "../../../rendering/graph-webgl.ts";
import {projectedSection,sectionSample,sectionSource} from "./section.ts";

function rgb(hex:string):RGB{
  const component=(i:number)=>parseInt(hex.slice(i,i+2),16)/255;
  return [component(1),component(3),component(5)];
}
function palette(){
  const css=getComputedStyle(document.documentElement);
  const token=(name:string)=>css.getPropertyValue("--"+name).trim();
  const background=rgb(token("paper")),ink=rgb(token("ink")),series=rgb(token("series"));
  const mix=(color:RGB,n:number):RGB=>{
    const value=(i:0|1|2)=>background[i]+(color[i]-background[i])*n;
    return [value(0),value(1),value(2)];
  };
  const axis=mix(ink,parseFloat(token("axis-ink"))/100);
  const colors:SaddleColors={background,ink,grid:mix(ink,parseFloat(token("major"))/100),
    x:axis,y:axis,z:axis,section:rgb(token("accent")),plane:mix(series,.5),surface:mix(series,.68)};
  return {colors,pen:parseFloat(token("pen"))};
}

export function pairedSection(params:URLSearchParams,save:()=>void,interrupt:()=>void){
  const host=document.querySelector<HTMLElement>("#saddle")!;
  const spatial=host.querySelector<HTMLElement>(".drawing")!,flat=host.querySelectorAll<HTMLElement>(".drawing")[1]!;
  const medium=host.querySelector("#medium")!,notice=host.querySelector<HTMLElement>("#gpu-status")!;
  const canvas=spatial.querySelector("canvas")!,fallback=spatial.querySelector("svg")!;
  const slice=host.querySelector<HTMLInputElement>("#slice")!,turn=host.querySelector<HTMLInputElement>("#turn")!;
  const inspect=host.querySelector<HTMLButtonElement>("#inspect")!;
  const yLabel=host.querySelector<HTMLOutputElement>('[for="slice"]')!,angle=host.querySelector<HTMLOutputElement>('[for="turn"]')!;
  // Keep a paused sample at full precision even though the slider displays
  // whole percentages. The address is also a reversible camera bookmark.
  let inspection=0;
  for(const el of [slice,turn]){
    const raw=params.get(el.id),v=Number(raw);
    if(raw?.trim()&&Number.isFinite(v)&&v>=Number(el.min)&&v<=Number(el.max)){
      el.value=raw;
      if(el===turn)inspection=v/100;
    }
  }
  const player=createSectionPlayback(sectionSource(slice.valueAsNumber),
    {view:{...initialSectionView,inspection}});
  let disposed=false;
  let renderer:SaddleRenderer|undefined,style=palette(),size=0,previousY=NaN,visible=false;
  const tags=spatial.querySelectorAll<HTMLElement>(".tick");
  function updateSvg(el:HTMLElement,state:SectionPlaybackSnapshot){
    const {paths}=projectedSection(state);
    const svg=el.querySelector("svg")!;
    svg.querySelector(".major")!.setAttribute("d",paths.grid);
    svg.querySelector(".axes")!.setAttribute("d",paths.axes);
    svg.querySelector(".boundary")!.setAttribute("d",paths.outline);
    svg.querySelector(".boundary")!.setAttribute("opacity",String(state.frame.context));
    svg.querySelector(".cut")!.setAttribute("d",paths.curve);
  }
  function draw(state=player.snapshot()){
    const {source,frame,view,status}=state,y=source.y;
    if(y!==previousY){
      previousY=y;
      updateSvg(flat,sectionSample(y,1));
      yLabel.value="y = "+y;
      slice.setAttribute("aria-valuetext",yLabel.value);
      for(const el of [spatial,flat])el.setAttribute("aria-label",describeSaddleSection(source));
    }
    turn.value=String(view.inspection*100);
    angle.value=turn.value+"%";
    const returning=view.inspection===1||(view.inspection>0&&reverse);
    inspect.textContent=status==="playing"?"Pause":returning?"Return":"Face on";
    if(!visible||!size)return;
    const graph=sectionGraph(state,size,size);
    if(renderer){
      renderer.draw({projection:createSaddleProjection(graph),surface:frame.surface,denominator:source.denominator,
        pen:style.pen,surfaceStrength:.48,lit:true,mesh:true,planes:false,
        section:{y,context:frame.context,heightOffset:frame.heightOffset}},size,size,style.colors);
    }else updateSvg(spatial,state);
    const points=projectGraphPoints3DToWebGLScreen(graph,[{x:3.64,y,z:0},{x:0,y,z:3.64}]);
    tags.forEach((tag,i)=>{
      tag.style.left=points[i]!.x+"px";tag.style.top=points[i]!.y+"px";
    });
  }
  function remember(){
    params.set("slice",slice.value);
    params.set("turn",String(player.snapshot().view.inspection*100));
    save();
  }
  function pause(){
    if(!disposed&&playing)player.pause();
  }
  let playing=false,reverse=false;
  const unsubscribe=player.subscribe(state=>{
    draw(state);
    if(playing&&state.status==="paused")remember();
    playing=state.status==="playing";
  });
  slice.oninput=()=>{interrupt();player.updateSource(sectionSource(slice.valueAsNumber));};
  turn.oninput=()=>{interrupt();reverse=false;player.seek(turn.valueAsNumber/100);};
  slice.onchange=turn.onchange=remember;
  inspect.onclick=()=>{
    if(playing){pause();return;}
    interrupt();
    const current=player.snapshot().view.inspection;
    if(current===0||current===1)reverse=current===1;
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){player.seek(reverse?0:1);remember();}
    else player.play(reverse?"rewind":"forward");
  };
  host.querySelector<HTMLElement>(".slice-tools")!.hidden=false;
  function unavailable(message:string){
    if(disposed)return;
    renderer?.dispose();renderer=undefined;
    canvas.hidden=true;fallback.removeAttribute("hidden");medium.textContent="Section · SVG";
    notice.hidden=false;notice.textContent=message;
    pause();draw();
  }
  let attempted=false;
  function acquire(){
    if(attempted||!visible||!size)return;
    attempted=true;
    if(matchMedia("(forced-colors: active)").matches){unavailable("High contrast uses the SVG section.");return;}
    const {mesh,lines}=sectionGeometry();
    const result=createSaddleRenderer(canvas,()=>unavailable("WebGL context lost. Showing the section in SVG."),mesh,lines);
    if(result.status==="unavailable"){unavailable(result.reason);return;}
    renderer=result.renderer;
    canvas.hidden=false;fallback.setAttribute("hidden","");medium.textContent="Surface · WebGL";
  }
  const resize=new ResizeObserver(entries=>{if(disposed)return;size=entries[0]!.contentRect.width;acquire();draw();});
  const visibility=new IntersectionObserver(entries=>{
    if(disposed)return;
    visible=entries[0]!.isIntersecting;
    if(!visible)pause();
    else {acquire();draw();}
  });
  resize.observe(spatial);visibility.observe(host);
  draw();
  window.addEventListener("pagehide",e=>{
    pause();
    if(e.persisted)return;
    disposed=true;
    resize.disconnect();visibility.disconnect();unsubscribe();player.dispose();renderer?.dispose();
  });
  return {pause,repaint(){if(disposed)return;style=palette();draw();}};
}
