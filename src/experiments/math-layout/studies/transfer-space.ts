import {planKpEquationMotionPathBetweenPoints,sampleKpEquationMotionPath} from "../../../rendering/equation-motion-path-planner.ts";
import {LayoutGap} from "../layout-values.ts";
import {mix,type Pane} from "./transfer-panes.ts";

function invert(m:DOMMatrix|null){
  if(!m||m.is2D===false||![m.a,m.b,m.c,m.d,m.e,m.f].every(Number.isFinite)||Math.abs(m.a*m.d-m.b*m.c)<1e-10)
    throw new LayoutGap("plane","This transfer needs an invertible planar parent.");
  // Chromium can expose an SVGMatrix here despite the DOMMatrix type.
  // Normalize the six planar coefficients before mixing the two APIs.
  return new DOMMatrix([m.a,m.b,m.c,m.d,m.e,m.f]).inverse();
}

// Only the two outer SVG roots are measured. Sliding and rotating descendants
// are evaluated from their own poses in the very same frame as the label.
export function space(overlay:SVGSVGElement,a:Pane,b:Pane){
  const scope=invert(overlay.getScreenCTM());
  function locate(pane:Pane){
    const {host,paper}=pane;
    const frame=paper.getScreenCTM();
    if(!frame)throw new LayoutGap("plane","Attach both surfaces before measuring them.");
    invert(frame);
    const clip=host.getBoundingClientRect();
    const corner=scope.transformPoint({x:clip.left+host.clientLeft,y:clip.top+host.clientTop});
    return {world:scope.multiply(frame),cx:paper.clientWidth/2,cy:paper.clientHeight/2,
      x:corner.x,y:corner.y,w:host.clientWidth,h:host.clientHeight};
  }
  const start=locate(a),end=locate(b),w=overlay.clientWidth,h=overlay.clientHeight;
  return {start,end,w,h,stacked:end.y-start.y>50};
}
type Parent=ReturnType<typeof space>["start"];
export function parentPose(pane:Parent,p:number,side:1|-1,moving:boolean,rotate=true){
  const turn=moving?Math.sin(p*Math.PI)*side:0;
  const local=new DOMMatrix().translate(pane.cx+turn*12,pane.cy+turn*(rotate?17:5))
    .rotate(rotate?turn*6:0).scale(1-.06*turn);
  return {local,world:pane.world.multiply(local)};
}

export function flight(a:DOMMatrix,b:DOMMatrix,t:number,stacked:boolean){
  const path=planKpEquationMotionPathBetweenPoints({id:"carried",start:{x:a.e,y:a.f},end:{x:b.e,y:b.f},
    moverRadius:0,clearance:stacked?65:80,variants:stacked?["around-right"]:["arc-above"]}).selected;
  const point=sampleKpEquationMotionPath(path,t);
  const pose=new DOMMatrix([mix(a.a,b.a,t),mix(a.b,b.b,t),mix(a.c,b.c,t),mix(a.d,b.d,t),point.x,point.y]);
  invert(pose);
  return pose;
}
export function clipAt(g:ReturnType<typeof space>,t:number){
  const pane=t<.5?g.start:g.end,open=Math.min(1,Math.min(t,1-t)*6);
  return {x:mix(pane.x,0,open),y:mix(pane.y,0,open),width:mix(pane.w,g.w,open),height:mix(pane.h,g.h,open)};
}
