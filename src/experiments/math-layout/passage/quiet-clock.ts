import {orders} from "../course/composition.ts";
import type {Position} from "./position.ts";
import {movingAt,smooth,stageAt,type Span} from "./corridor.ts";
import type {Values} from "./tuning.ts";

// Positions are distances along the same paper used by dragging and
// scrolling. Only autoplay assigns milliseconds to those distances.
export function quietClock(spans:readonly Span[],tune:Pick<Values,"restMs"|"prepare"|"land">){
  const intervals:{move:number;a:number;b:number;start:number;ms:number;speed:number;operation:boolean}[]=[];
  let duration=0;
  spans.forEach((s,move)=>{
    const add=(a:number,b:number,ms:number,operation=false)=>{
      if(a===b)return;
      intervals.push({move,a,b,start:duration,ms,speed:(b-a)*s.length/ms,operation});
      duration+=ms;
    };
    add(0,s.origin,tune.restMs);
    add(s.origin,s.enter,tune.restMs);
    add(s.enter,s.begin,tune.prepare);
    // The final settling beat is part of the lit rail's motion. Keep
    // progressing through it, all the way to the next paragraph.
    add(s.begin,s.finish,orders.fg.proof.moves[move]!.ms+(s.crossing==="lit"&&!s.fixed?.radius&&!s.fixed?.enclosed?tune.land:0),true);
    add(s.finish,s.midpoint,tune.land);
    add(s.midpoint,1,tune.restMs);
  });
  // Match the operation's speed at each end without letting a long hold
  // overshoot its boundaries. Stable slopes also make reversal invertible.
  const slope=(i:number)=>{
    const a=intervals[i-1],b=intervals[i];
    if(!a||!b)return 0;
    const speed=a.operation?a.speed:b.operation?b.speed:2*a.speed*b.speed/(a.speed+b.speed);
    return Math.min(speed,2*a.speed,2*b.speed);
  };
  const pieces=intervals.map((item,i)=>{
    const from=slope(i)/item.speed,to=slope(i+1)/item.speed;
    const ease=(p:number)=>from===1&&to===1?p:smooth(p)+p*(1-p)*((1-p)*from-p*to);
    return {...item,ease};
  });
  return {duration,atTime(ms:number):Position{
    const t=Math.max(0,Math.min(ms,duration));
    const piece=pieces.find(p=>t<p.start+p.ms)??pieces.at(-1)!;
    const {move,a,b,start}=piece;
    // Extra scroll room changes the paper coordinate only. Play, rewind
    // and time-based fine steps must retain the original proof clock.
    const fraction=piece.ease((t-start)/piece.ms);
    const travel=t===duration?1:piece.operation&&spans[move]!.fixed?.scrollWindow?
      movingAt(spans[move]!,fraction):a+(b-a)*fraction;
    return {move,travel,progress:stageAt(spans[move]!,travel).progress};
  },timeOf({move,travel}:Position){
    const piece=pieces.find(p=>p.move===move&&travel<=p.b)!;
    if(travel===piece.a)return piece.start;
    if(travel===piece.b)return piece.start+piece.ms;
    const target=piece.operation&&spans[move]!.fixed?.scrollWindow?
      stageAt(spans[move]!,travel).progress:(travel-piece.a)/(piece.b-piece.a);
    let lo=0,hi=1;
    for(let n=0;n<40;n++){
      const p=(lo+hi)/2;
      if(piece.ease(p)<target)lo=p;else hi=p;
    }
    return piece.start+piece.ms*(lo+hi)/2;
  }};
}
