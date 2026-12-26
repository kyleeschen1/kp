import {LayoutGap} from "../layout-values.ts";
import {smooth} from "../passage/corridor.ts";

type Subject="point"|"angle"|"complex"|"column"|"output";
type Cue<K extends string>={id:string;kind:K;text:string;
  focus:readonly [Subject]|readonly [Subject,Subject]};
type Score=readonly [Cue<"introduce">,Cue<"explain">,Cue<"transform">,Cue<"compare">];

export const lessons=[
  {id:"circle",title:"A quarter turn",matrix:false,cues:[
    {id:"one",kind:"introduce",focus:["point"],text:"Start at 1 on the real axis."},
    {id:"height",kind:"explain",focus:["point"],text:"The top of the circle represents <i>i</i>."},
    {id:"rotate",kind:"transform",focus:["point","angle"],text:"Turn a quarter circle counterclockwise."},
    {id:"arrive",kind:"compare",focus:["point","complex"],text:"At 90°, the point lands on <i>i</i>."}
  ]},
  {id:"matrix",title:"Rotation matrix",matrix:true,cues:[
    {id:"input",kind:"introduce",focus:["point"],text:"Start again at (1, 0)."},
    {id:"select",kind:"explain",focus:["column","output"],text:"Multiplying by (1, 0) selects the first column."},
    {id:"follow",kind:"transform",focus:["point","output"],text:"Turn again. Read the point’s coordinates on the right."},
    {id:"match",kind:"compare",focus:["column","output"],text:"At 90°, cosine is 0 and sine is 1. The first column gives (0, 1)."}
  ]}
] as const satisfies readonly {id:string;title:string;matrix:boolean;cues:Score}[];
export type Lesson=typeof lessons[number];

// Tune the reading position here. Both blocks use one stable viewport.
export const readingPosition=.56;

export function turnDuration(em:number,height:number){
  return Math.max(12*em,Math.min(32*em,.55*height));
}

// Reserve the tallest composition so adding the matrix preserves the reading position.
export function station(height:number,above:number,em:number){
  const anchor=Math.max(height*readingPosition,above+em);
  return height-anchor>=6*em?anchor:undefined;
}

// The scroll budget lives outside the text. During the turn every extra
// pixel advances the angle and leaves the entire sheet in the same place.
// Commentary borrows fewer pixels and always keeps moving.
export function clock(top:number,starts:readonly number[],em:number,height:number,prior:number){
  const [first,explain,turn,last]=starts;
  if(starts.length!==4||first!==0||explain===undefined||turn===undefined||last===undefined||
      !(em>0&&height>0&&first<explain&&explain<turn&&turn<last&&Number.isFinite(top+prior+last+em+height)))
    throw new LayoutGap("captions","Measure four ordered captions in the open block.");
  const softness=Math.min(em*1.4,explain*.6,(turn-explain)*.6);
  const duration=turnDuration(em,height);
  const origin=top+prior;
  const start=origin+turn+softness,end=start+duration;
  // Let the completed stroke sit briefly under the pointer before the
  // next scroll pixels return to the text. Reverse visits the same pose.
  const landing=em;
  const release=end+landing;
  const added=duration+landing+softness;
  const catchStart=origin+explain-softness*.7;
  const at=(scroll:number)=>{
    const held=Math.max(0,Math.min(duration+landing,scroll-start));
    const slower=softness*smooth((scroll-catchStart)/(2.4*softness));
    const shift=slower+held;
    const travel=scroll-origin-shift;
    const pin=Math.max(0,Math.min(last,travel));
    const contact=em*.9;
    const index=travel>=last-contact?3:travel>=turn-contact?2:travel>=explain-contact?1:0;
    const matrix=smooth(travel/explain);
    const reveal=smooth(1-Math.max(0,start-scroll,scroll-release)/contact);
    return {pin,shift,index,reveal,matrix,progress:Math.min(1,held/duration),inside:scroll>=start&&scroll<=release};
  };
  return {at,origin,start,end,release,added,last,duration,stops:[origin,origin+explain+softness/2,start,origin+last+added],
    seek:(p:number)=>start+p*duration};
}
