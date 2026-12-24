import {glyphBox,scaleBox,type Box,type Piece} from "../face/box.ts";
import {lookup,scriptScale,type Depth} from "../face/math-face.ts";
import {scripts} from "../face/stack.ts";
import {typeset} from "../face/typeset.ts";
import {monomial} from "../course/power-grid.ts";
import {pieceTracks} from "../course/piece-tracks.ts";
import {LayoutGap} from "../layout-values.ts";
import {branch} from "../slot-sample.ts";
import {sampleKpLessonCanonicalDistributionMotion} from "../../../animation/distribution-motion-profile.ts";
import {opticalFamily} from "./optical-forms.ts";

const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function check(p:number){
  if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("position","Choose a fraction from zero to one.");
}

function scaled(level:Depth):Box{
  const parent=glyphBox("x."+level,"x",lookup("x","x",0),level);
  if(level===2)return parent;
  const child=level===0?1:2;
  return scripts(parent,scaleBox(scaled(child),scriptScale(child)/scriptScale(level)),undefined,false);
}
export function opticalPowers(){
  const a=scaled(0),b=typeset({base:"x",sup:{base:"x",sup:"x"}});
  const family=opticalFamily("x");
  const tracks=b.marks.map((m,i)=>{
    const from=a.marks[i]!;
    if(m.kind!=="glyph"||m.size!==from.size||m.glyph.id!==family.masters[m.level]!.g.id)
      throw new LayoutGap(m.id,"Each power needs a registered drawing at its own size.");
    return (p:number)=>{
      const level=m.level*p;
      const {d,advance,glyph}=family.sample(level);
      return {d,advance:advance*m.size,glyph,x:mix(from.x,m.x,p),y:mix(from.y,m.y,p),size:m.size};
    };
  });
  return {a,b,sample(p:number){
    check(p);
    const marks=tracks.map(f=>f(p));
    const last=marks.at(-1)!;
    const tail=b.marks.at(-1)!;
    const padding=b.width-tail.x-tail.size*family.masters[2]!.g.width;
    return {marks,width:last.x+last.advance+padding};
  }};
}

function two(m:Piece|undefined,level:Depth){
  if(!m||m.kind!=="glyph"||m.glyph.id!==lookup("2","degree",level).id||m.size!==scriptScale(level))
    throw new LayoutGap("degree","Use the declared exponent and the matching coefficient.");
  return m;
}
export function degreeFlight(){
  const proof=monomial({m:2,n:2}),plan=pieceTracks(proof);
  const a=plan.states[0]!,b=plan.states[1]!;
  const m=two(a.groups.get("power")?.[0]?.mark,1),leader=two(b.groups.get("power")?.[0]?.mark,1);
  const end=two(b.groups.get("coefficient")?.[0]?.mark,0);
  if(proof.moves[0]!.split?.["coefficient"]!=="power")
    throw new LayoutGap("coefficient","The coefficient must descend from the original exponent.");
  const family=opticalFamily("2");
  const path={m,leader,end,height:(m.glyph.rise+m.glyph.depth)*m.size,clearance:a.box.rise+.14};
  const tracks=[...b.marks].map(([key,{mark:to,part}])=>{
    const source=a.marks.get(key)?.mark;
    if(!source&&part!=="subtract"&&part!=="coefficient")
      throw new LayoutGap(key,"Name the origin of each new role.");
    return {key,part,to,source};
  });
  function sample(p:number){
    check(p);
    const motion=sampleKpLessonCanonicalDistributionMotion(p);
    const {leaderProgress:t,followerProgress:u}=motion;
    const copy=branch(path,motion);
    const letter=family.sample(1-u);
    const size=mix(m.size,end.size,u);
    const positions=tracks.map(({to,part,source})=>{
      if(part==="coefficient")return {...copy,size};
      if(source)return {x:mix(source.x,to.x,t),y:mix(source.y,to.y,t),size:source.size,opacity:1};
      const f=Math.max(0,Math.min(1,(t-.83)/.17));
      return {x:to.x,y:to.y,size:to.size,opacity:f*f*(3-2*f)};
    });
    return {positions,d:letter.d,glyph:letter.glyph,advance:letter.advance*size,level:1-u};
  }
  return {proof,plan,m,end,tracks,sample};
}
