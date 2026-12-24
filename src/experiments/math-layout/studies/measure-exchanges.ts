import type {Book} from "./exchanges.ts";

export function byBrowser(book:Book,em:number){
  const probe=document.createElement("div");
  Object.assign(probe.style,{fontSize:em+"px",lineHeight:"0",position:"absolute",left:"0",top:"0",
    width:"max-content",visibility:"hidden",whiteSpace:"nowrap",pointerEvents:"none"});
  probe.setAttribute("aria-hidden","true");
  const layouts=book.orders.map(order=>{
    const row=probe.appendChild(document.createElement("div"));
    Object.assign(row.style,{position:"absolute",left:"0",top:"0",width:"max-content"});
    const slots:HTMLSpanElement[]=[];
    for(const [i,index] of order.entries()){
      const item=book.items[index]!;
      const blank=row.appendChild(document.createElement("span"));
      // Empty inline boxes expose a baseline at their bottom. Lower that
      // edge by the measured depth to use the mathematical baseline.
      Object.assign(blank.style,{display:"inline-block",width:item.width+"em",height:item.rise+item.depth+"em",
        marginLeft:(i===0?0:book.space)+"em",verticalAlign:-item.depth+"em"});
      slots[index]=blank;
    }
    return slots;
  });
  document.body.append(probe);
  try{
    // All placements exist before the first read. There are no writes
    // between reads and no browser measurements in the playback loop.
    const origin=probe.getBoundingClientRect();
    let reads=1;
    const positions=layouts.map(row=>row.map((slot,index)=>{
      const r=slot.getBoundingClientRect();reads++;
      return {x:(r.x-origin.x)/em,y:(r.y-origin.y)/em+book.items[index]!.rise-book.rise};
    }));
    return {positions,reads};
  }finally{probe.remove();}
}
