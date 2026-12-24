import { cases, tex, type Notation } from "../cases.ts";
import { glyphHeight, layout, LayoutGap, thickness, type Mark } from "../layout.ts";

const token = (glyph:string,occurrence:string) => ({glyph,occurrence});
const square = (glyph:string) => ({base:token(glyph,glyph),sup:token("2",glyph+".exponent")});
const lerp = (a:number,b:number,t:number) => (1-t)*a+t*b;
function ease(t:number) {
  return t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t);
}

function endpoint(n: Notation) {
  const box = layout(n);
  const hook = box.marks.find(m=>m.id==="root.hook");
  const roof = box.marks.find(m=>m.id==="root.roof");
  if (hook?.kind !== "glyph" || roof?.kind !== "rule")
    throw new LayoutGap("root","Missing hook or roof.");
  const positions = new Map<string,Mark>();
  for (const m of box.marks) {
    if (m===hook || m===roof) continue;
    const key = m.occurrence ?? (m.kind === "rule" ? "fraction.bar" : undefined);
    if (!key || positions.has(key)) throw new LayoutGap(m.id,"The mark needs a unique identity.");
    positions.set(key,m);
  }
  return {n,box,hook,roof,positions,height:glyphHeight(hook)};
}

export function rootStudy(indexed:boolean, sumOfSquares:boolean) {
  const wrap = (root:Notation) => indexed ? {root,index:token("3","index")} : {root};
  const sum = {row:[square("x"),token("+","sum"),sumOfSquares ? square("y") : token("1","one")]};
  const denominator = sumOfSquares ? token("z","z") :
    {row:[token("y","y"),token("-","difference"),token("1","unit")]};
  const small = endpoint(wrap(token("x","x")));
  const wide = endpoint(wrap(sum));
  const tall = endpoint(wrap({numerator:sum,denominator}));
  const original = cases.find(item=>item.id==="radical");
  if (indexed && !sumOfSquares && (!original || tex(original.notation) !== tex(tall.n)))
    throw new LayoutGap("case 02","This branch must end at the original indexed root.");
  const tracks = [...tall.positions].map(([key,end]) => {
    const first = small.positions.get(key), second = wide.positions.get(key);
    for (const other of [first,second]) {
      if (other && (other.kind!==end.kind || other.size!==end.size ||
        (other.kind==="glyph" && end.kind==="glyph" && (end.face!==other.face || end.char!==other.char))))
        throw new LayoutGap(key,"Retained letters require the same glyph at both stops.");
    }
    return {key,first,second,end};
  });
  const bar = tall.positions.get("fraction.bar");
  const lift = wide.positions.get("x")!.y - tall.positions.get("x")!.y;
  const topDepth = layout(sum,"text").depth;
  if (bar?.kind !== "rule" || lift<=0) throw new LayoutGap("fraction","Missing vertical change.");
  // Start the division only after the lowest descender in the entire
  // numerator has cleared the future top edge of the rule.
  const cleared = (topDepth-bar.y+2*thickness)/lift;
  if (cleared >= 1) throw new LayoutGap("fraction","No room for a separate division.");
  return { states:[small,wide,tall] as const,tracks, indexed, sumOfSquares,bar,cleared,topDepth };
}

export type RootStudy = ReturnType<typeof rootStudy>;

export function rootFrame(plan:RootStudy,p:number) {
  if (p<0 || p>1 || !Number.isFinite(p)) throw new LayoutGap("radical","Expected a unit progress sample.");
  const segment = p<=.5 ? 0 : 1;
  const t = ease(2*p-segment);
  const a = plan.states[segment], b = plan.states[segment+1]!;
  const x = lerp(a.hook.x,b.hook.x,t);
  const roof = {x:lerp(a.roof.x,b.roof.x,t),y:lerp(a.roof.y,b.roof.y,t),width:lerp(a.roof.width,b.roof.width,t)};
  const height = lerp(a.height,b.height,t);
  const foot = {x:x+.40,y:roof.y+height};
  const start = {x:x+.065,y:foot.y-.34}, shoulder = {x:x+.183,y:foot.y-.42};
  const corner = {x:roof.x+thickness/2,y:roof.y};
  // Preserve the two lengths of the little check. Only the long
  // diagonal rotates and lengthens as the fixed glyph size changes.
  const leg = {length:Math.hypot(corner.x-foot.x,corner.y-foot.y),
    angle:Math.atan2(corner.y-foot.y,corner.x-foot.x)};
  const group = segment===0 ? 0 : ease((t-plan.cleared)/(1-plan.cleared));
  const center = plan.bar.x+plan.bar.width/2;
  const marks = plan.tracks.map(({key,first,second,end}) => {
    if (!second) return {key,x:lerp(center,end.x,group),y:lerp(plan.bar.y,end.y,group),
      width:end.kind==="rule"?end.width*group:0,scale:end.kind==="rule"?1:group,visible:group>0};
    const target = segment===0 ? second : end;
    const from = segment===0 ? first ?? {x:a.roof.x+a.roof.width,y:0} : second;
    const scale = first || segment===1 ? 1 : t;
    return {key,x:lerp(from.x,target.x,t),y:lerp(from.y,target.y,t),width:0,scale,visible:scale>0};
  });
  return {roof,start,shoulder,foot,leg,corner,marks,height};
}
