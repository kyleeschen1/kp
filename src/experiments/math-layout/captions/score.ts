import {LayoutGap} from "../layout-values.ts";
import {smooth} from "../passage/corridor.ts";

type Subject="point"|"coordinates"|"complex"|"column"|"output";
type Cue<K extends string>={id:string;kind:K;text:string;
  focus:readonly [Subject]|readonly [Subject,Subject]};
type Score=readonly [Cue<"introduce">,Cue<"explain">,Cue<"transform">,Cue<"compare">];

export const lessons=[
  {id:"circle",title:"A quarter turn",matrix:false,cues:[
    {id:"one",kind:"introduce",focus:["point"],text:"Start at 1 on the real axis."},
    {id:"height",kind:"explain",focus:["coordinates","complex"],text:"Read the point (<i>x</i>, <i>y</i>) as <i>x</i> + <i>iy</i>. Its height gives the imaginary part."},
    {id:"rotate",kind:"transform",focus:["point","coordinates"],text:"Turn toward <i>i</i>. Watch <i>x</i> shrink as <i>y</i> grows."},
    {id:"arrive",kind:"compare",focus:["point","complex"],text:"At 90°, the point is (0, 1). That’s <i>i</i>."}
  ]},
  {id:"matrix",title:"Rotation matrix",matrix:true,cues:[
    {id:"input",kind:"introduce",focus:["point","column"],text:"Start at (1, 0) again. This time, read the turn from the matrix."},
    {id:"select",kind:"explain",focus:["column","output"],text:"The 1 selects the first column. The 0 drops the second."},
    {id:"follow",kind:"transform",focus:["point","output"],text:"Turn the point. Its coordinates are the two entries on the right."},
    {id:"match",kind:"compare",focus:["column","output"],text:"At 90°, cosine is 0 and sine is 1. The first column gives (0, 1)."}
  ]}
] as const satisfies readonly {id:string;title:string;matrix:boolean;cues:Score}[];
export type Lesson=typeof lessons[number];

// The scroll budget lives outside the text. During the turn every extra
// pixel advances the angle and leaves the entire sheet in the same place.
// Commentary borrows fewer pixels and always keeps moving.
export function clock(top:number,starts:readonly number[],em:number,height:number,prior:number){
  const [first,explain,turn,last]=starts;
  if(starts.length!==4||first!==0||explain===undefined||turn===undefined||last===undefined||
      !(em>0&&height>0&&first<explain&&explain<turn&&turn<last&&Number.isFinite(top+prior+last+em+height)))
    throw new LayoutGap("captions","Measure four ordered captions in the open block.");
  const softness=Math.min(em*1.4,explain*.6,(turn-explain)*.6);
  const duration=Math.max(10*em,Math.min(18*em,.36*height));
  const origin=top+prior;
  const start=origin+turn+softness,end=start+duration;
  const added=duration+softness;
  const catchStart=origin+explain-softness*.7;
  const at=(scroll:number)=>{
    const held=Math.max(0,Math.min(duration,scroll-start));
    const slower=softness*smooth((scroll-catchStart)/(2.4*softness));
    const shift=slower+held;
    const travel=scroll-origin-shift;
    const pin=Math.max(0,Math.min(last,travel));
    const index=travel>=last-em*.85?3:travel>=turn-em*.85?2:travel>=explain-em*.85?1:0;
    const reveal=smooth(1-Math.max(0,start-scroll,scroll-end)/(1.25*em));
    return {pin,shift,index,reveal,progress:held/duration,inside:scroll>=start&&scroll<=end};
  };
  return {at,origin,start,end,added,last,duration,stops:[origin,origin+explain+softness/2,start,origin+last+added],
    seek:(p:number)=>start+p*duration};
}
