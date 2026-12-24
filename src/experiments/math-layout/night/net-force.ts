import {LayoutGap} from "../layout-values.ts";

export const collision=[
  {start:0,end:1,x:2,y:0},
  {start:1,end:3,x:0,y:3}
] as const;
export type Route={vectors:boolean;calculus:boolean};
export const routeRequirements=({vectors,calculus}:Route)=>[
  "signed area","impulse and momentum",
  ...(vectors?["vector addition"]:["horizontal projection"]),
  ...(calculus?["definite integral"]:["rectangle area"])
];

export function accumulate(time:number,route:Route,split:boolean){
  if(!Number.isFinite(time)||time<0||time>3)throw new LayoutGap("time","Choose a time between zero and three seconds.");
  const components=collision.map(({start,end,x,y})=>{
    const duration=Math.max(0,Math.min(end,time)-start);
    return {x:x*duration,y:y*duration,duration};
  });
  const pieces=collision.flatMap(({start,end,x,y})=>{
    const count=split?(end-start)*4:1;
    const dt=(end-start)/count;
    return Array.from({length:count},(_,i)=>{
      const t=start+i*dt;
      const duration=Math.max(0,Math.min(dt,time-t));
      return {start:t,duration,x,...route.vectors?{y}:{}};
    });
  });
  const x=components.reduce((sum,v)=>sum+v.x,0);
  const requirements=routeRequirements(route);
  const shared={time,requirements,pieces,calculus:route.calculus};
  // Projection changes the quantity under discussion. A missing
  // component must not be treated as a measured zero.
  if(!route.vectors)return {...shared,kind:"horizontal" as const,x,
    terms:components.map(({x,duration})=>({x,duration}))};
  return {...shared,kind:"vector" as const,x,y:components.reduce((sum,v)=>sum+v.y,0),terms:components};
}
export type Accumulation=ReturnType<typeof accumulate>;
