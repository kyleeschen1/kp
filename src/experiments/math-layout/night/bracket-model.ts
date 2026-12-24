import {cases,type Notation} from "../cases.ts";
import {bracketPart,layout,LayoutGap,matrixBody} from "../layout.ts";

export const cap=1.04;
const overlap=.075;
export const sides=[
  [bracketPart("left.top","⎡"),bracketPart("left.join","⎢"),bracketPart("left.bottom","⎣")],
  [bracketPart("right.top","⎤"),bracketPart("right.join","⎥"),bracketPart("right.bottom","⎦")]
] as const;
const middle=sides[0][1],unit=middle.rise+middle.depth;

export function joins(height:number){
  const span=height-2*cap;
  if(!(span>0)||!Number.isFinite(span)||span>4*(unit-2*overlap))
    throw new LayoutGap("brackets","This assembly covers only the two- and three-row example.");
  // All pieces keep the font's width. Overlap enough stem at both ends
  // to avoid a line of transparent pixels when stops land between pixels.
  const count=Math.ceil(span/(unit-2*overlap)),pitch=span/count;
  return Array.from({length:count},(_,i)=>{
    const center=-span/2+(i+.5)*pitch;
    return {top:center-unit/2,bottom:center+unit/2};
  });
}
const ease=(p:number)=>{const t=Math.min(Math.max(p,0),1);return t*t*(3-2*t);};
function body(rows:Notation[][]){
  return matrixBody("root",rows.map((row,i)=>row.map((cell,j)=>layout(cell,"text","root.cell"+i+"."+j))));
}
export function enclosure(){
  const target=cases.find(item=>item.id==="stretch")?.notation;
  if(!target||typeof target==="string"||!("matrix" in target)||target.matrix.length!==3)
    throw new LayoutGap("stretch","Expected case 12 with three rows.");
  const source={matrix:target.matrix.slice(0,2)};
  const small=body(source.matrix),large=body(target.matrix);
  const width=large.width+2*middle.width;
  const existing=new Map(small.marks.map(m=>[m.id,m]));
  const tracks=large.marks.map(end=>({end,first:existing.get(end.id)}));
  const from=small.rise+small.depth,to=large.rise+large.depth;
  const axis=(large.rise-large.depth)/2;
  return {source,target,tracks,width,from,to,partWidth:middle.width,
    frame(p:number){
      if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("stretch","Choose a position from zero to one.");
      const expand=ease(p*2),insert=ease(p*2-1);
      const lerp=(a:number,b:number)=>a+(b-a)*expand;
      const height=lerp(from,to);
      const marks=tracks.map(({first,end})=>({
        x:middle.width+(first?lerp(first.x,end.x):end.x),
        y:axis+(first?lerp(first.y,end.y):end.y),
        scale:first?1:insert
      }));
      return {height,marks,segments:joins(height)};
    }};
}
