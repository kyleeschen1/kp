import {LayoutGap} from "../layout-values.ts";

export type Item={id:string;label:string;reading:string;width:number;rise:number;depth:number;
  marks:{id:string;glyph:string;transform:string}[]};
export type Book={source:string;items:Item[];shapes:Record<string,string>;width:number;rise:number;depth:number;
  space:number;orders:number[][];moves:{left:number;right:number}[]};
export type Point={x:number;y:number};
export type Endpoints=Point[][];
export type Packet={book:Book;positions:Endpoints};

export function byMetrics(book:Book):Endpoints{
  return book.orders.map(order=>{
    const points:Point[]=[];
    const prefix=new Set<number>();
    for(const index of order){
      // Add identical prefixes in stable order. A completed swap cannot
      // nudge every following neighbor by a floating point unit.
      const x=book.items.reduce((n,item,j)=>prefix.has(j)?n+item.width:n,prefix.size*book.space);
      points[index]={x,y:0};
      prefix.add(index);
    }
    return points;
  });
}

export function checkedPositions(book:Book,positions:Endpoints){
  const fail=()=>{throw new LayoutGap("endpoints","Provide complete aligned placements for each written order.");};
  if(!book.moves.length||positions.length!==book.moves.length+1||positions.length!==book.orders.length)fail();
  for(const [i,order] of book.orders.entries()){
    const row=positions[i]!;
    if(row.length!==book.items.length||order.length!==row.length||new Set(order).size!==row.length)fail();
    let cursor=0;
    for(const id of order){
      const pt=row[id],item=book.items[id];
      if(!pt||!item||!Number.isFinite(pt.x)||!Number.isFinite(pt.y)||
        Math.abs(pt.x-cursor)>.04||Math.abs(pt.y)>.04)return fail();
      cursor+=item.width+book.space;
    }
  }
  return positions;
}
const ease=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v);
const lerp=(x:number,y:number,t:number)=>t===0?x:t===1?y:x+(y-x)*t;

export function sampleExchange(packet:Packet,p:number){
  const {book,positions}=packet;
  if(!(p>=0&&p<=1))throw new LayoutGap("seek","Choose a point in the derivation.");
  const steps=book.moves.length;
  const raw=p*steps;
  const beat=Math.abs(raw-Math.round(raw))<1e-12?Math.round(raw):raw;
  const i=Math.min(steps-1,Math.floor(beat));
  const phase=beat-i;
  const {left,right}=book.moves[i]!;
  // Clear the plus before either term crosses it. Vertical travel depends
  // on the tallest ink and deepest descender in this particular sum.
  const lift=(book.rise+book.depth+.24)*(ease(phase/.24)-ease((phase-.76)/.24));
  const across=ease((phase-.24)/.52);
  const points=positions[i]!.map(({x,y},j)=>{
    const after=positions[i+1]![j]!;
    return {x:lerp(x,after.x,across),y:lerp(y,after.y,across)+(j===left?lift:j===right?-lift:0)};
  });
  return {i,phase,points,left,right};
}
