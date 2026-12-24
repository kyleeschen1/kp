import {LayoutGap} from "../layout-values.ts";

export type Token={readonly id:string;readonly value:number};
type Event="heap"|"exchange"|"shrink"|"siblings"|"parent"|"sift";
type State={event:Event;order:readonly Token[];active:number;compared:readonly Token[];count:number};

export const input=[9,5,8,2,3].map((value,i)=>({id:"value."+i,value}));
export function extract(items:readonly Token[]){
  if(items.length!==5||new Set(items.map(t=>t.id)).size!==5||
    items.some((t,i)=>!t.id.trim()||!Number.isFinite(t.value)||i>0&&items[Math.floor((i-1)/2)]!.value<t.value))
    throw new LayoutGap("heap","Use a five-item max heap with distinct identities and finite values.");
  const order=[...items],states:State[]=[];
  let active=items.length,count=0;
  const record=(event:Event,compared:Token[]=[])=>states.push({event,order:[...order],active,count,compared});
  function swap(i:number,j:number){
    const first=order[i]!;
    order[i]=order[j]!;
    order[j]=first;
  }
  function greater(i:number,j:number,event:"siblings"|"parent"){
    count++;
    record(event,[order[i]!,order[j]!]);
    return order[i]!.value>order[j]!.value;
  }
  record("heap");
  swap(0,active-1);
  record("exchange");
  active--;
  record("shrink");
  let i=0;
  while(2*i+1<active){
    const left=2*i+1,right=left+1;
    const larger=right<active&&greater(right,left,"siblings")?right:left;
    if(!greater(larger,i,"parent"))break;
    swap(larger,i);
    i=larger;
    record("sift");
  }
  return states;
}

export const trace=extract(input);
export const tree=[{x:244,y:52},{x:116,y:154},{x:369,y:154},{x:54,y:260},{x:202,y:260}];
export const suffix={x:432,y:260};
export const array=input.map((_,i)=>({x:64+98*i,y:112}));
export type View="tree"|"array";
type Point={x:number;y:number};
function path(a:Point,b:Point,t:number,view:View){
  if(t===0||a===b)return a;
  if(t===1)return b;
  const dx=b.x-a.x,dy=b.y-a.y;
  // Leave the array row before passing an adjacent value. Both ends
  // reach the same lane at the first neighboring column in either direction.
  const columns=Math.abs(dx)/(array[1]!.x-array[0]!.x);
  const travel=Math.min(1,columns*Math.min(t,1-t));
  const lift=view==="array"?68*Math.sin(travel*Math.PI/2):40*Math.sin(Math.PI*t);
  const offset=lift/Math.hypot(dx,dy);
  return {x:a.x+dx*t+dy*offset,y:a.y+dy*t-dx*offset};
}

export function frame(p:number){
  if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("heap.time","Use a position from zero to one.");
  const beat=p*(trace.length-1);
  const a=trace[Math.floor(beat)]!,b=trace[Math.ceil(beat)]!;
  const u=beat%1,t=u*u*(3-2*u);
  // Active membership changes at the start of the withdrawal. The moving
  // copy in the tree no longer has a parent while travelling to output.
  const state=b.event==="shrink"||b.compared.length?b:a;
  const moving=beat%1!==0;
  function placement(view:View,token:Token){
    const before=a.order.indexOf(token),after=b.order.indexOf(token);
    if(Math.min(before,after)<0)throw new LayoutGap("heap.token","This item belongs to a different trace.");
    const start=view==="array"?array[before]!:before>=a.active?suffix:tree[before]!;
    const end=view==="array"?array[after]!:after>=b.active?suffix:tree[after]!;
    const point=path(start,end,t,view);
    return {...point,before,after,output:before>=state.active,
      comparing:state===b&&state.compared.includes(token)};
  }
  return {state,placement,moving,next:b.event};
}
