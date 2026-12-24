import { draw } from "../ink.ts";
import { thickness } from "../layout.ts";
import { svg, number } from "./dom.ts";
import { rootFrame, type RootStudy } from "./root-study.ts";

const u = (v:number) => 1000*v;
const point = ({x,y}:{x:number;y:number}) => u(x)+" "+u(y);

export function rootInk(host:HTMLElement,plan:RootStudy,outline:boolean) {
  const width = Math.max(...plan.states.map(s=>s.box.width))+.28;
  const rise = Math.max(...plan.states.map(s=>s.box.rise))+.15;
  const depth = Math.max(...plan.states.map(s=>s.box.depth))+.15;
  const ink = draw({width,rise,depth,marks:plan.tracks.map(t=>t.end)});
  const letters = [...ink.querySelectorAll<SVGElement>("[data-instance]")];
  const groups = letters.map((node,i) => {
    const track = plan.tracks[i]!;
    const part = svg(ink,"g",{"data-root-part":track.key});
    part.append(node);
    return node;
  });
  const color = "var(--teal)", weight = u(thickness);
  const stroke = {fill:"none",stroke:color,"stroke-linecap":"round","stroke-linejoin":"round","stroke-width":weight};
  const top = svg(ink,"rect",{width:1000,height:weight,y:-weight/2,fill:color,"data-root-part":"roof"});
  const path = svg(ink,"path",{...stroke,"data-root-part":outline?"outline":"nose"});
  const leg = outline ? undefined : svg(ink,"rect",{width:1000,height:weight,y:-weight/2,fill:color,"data-root-part":"leg"});
  const joint = svg(ink,"circle",{r:weight/2,fill:color,"data-root-part":"corner"});
  if (leg) {
    const { start,shoulder,foot } = rootFrame(plan,0);
    const relative = (p:typeof foot) => point({x:p.x-foot.x,y:p.y-foot.y});
    path.setAttribute("d","M"+relative(start)+"L"+relative(shoulder)+"L0 0");
  }
  host.replaceChildren(ink);
  return (p:number) => {
    const frame = rootFrame(plan,p);
    const { roof,corner,foot } = frame;
    frame.marks.forEach(({x,y,width,visible,scale},i) => {
      const {end} = plan.tracks[i]!;
      const stretch = end.kind==="rule" ? width/end.width : 1;
      const node = groups[i]!;
      node.setAttribute("transform",`translate(${u(x)} ${u(y)}) scale(${stretch*end.size*scale} ${end.size*scale})`);
      node.setAttribute("visibility",visible?"visible":"hidden");
    });
    top.setAttribute("transform",`translate(${point(roof)}) scale(${roof.width} 1)`);
    joint.setAttribute("transform",`translate(${point(corner)})`);
    if (leg) {
      path.setAttribute("transform",`translate(${point(foot)})`);
      leg.setAttribute("transform",`translate(${point(foot)}) rotate(${frame.leg.angle*180/Math.PI}) scale(${frame.leg.length} 1)`);
    } else {
      path.setAttribute("d","M"+[frame.start,frame.shoulder,foot,corner].map(point).join("L"));
    }
    return `Roof ${number(roof.width)} em   ·   Height ${number(frame.height)} em   ·   Stroke ${thickness} em`;
  };
}
