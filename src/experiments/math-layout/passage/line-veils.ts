// A soft surface follows each actual line of type. Read only during layout
// invalidation, and keep the surfaces out of the selectable text flow.
export function lineVeils(passages:HTMLElement[]){
  const cues=passages.map(p=>p.querySelector<HTMLElement>(".cue")!);
  return (active:boolean)=>{
    const bounds=cues.map(cue=>{
      const rows:{left:number;right:number;top:number;bottom:number}[]=[];
      if(!active)return rows;
      const origin=cue.getBoundingClientRect();
      for(const word of cue.querySelectorAll(".spoken,#why,.action")){
        for(const r of word.getClientRects()){
          if(!r.width||!r.height)continue;
          const row=rows.at(-1);
          if(row&&r.top-origin.top<row.bottom-1){
            row.left=Math.min(row.left,r.left-origin.left);
            row.right=Math.max(row.right,r.right-origin.left);
            row.bottom=Math.max(row.bottom,r.bottom-origin.top);
          }else rows.push({left:r.left-origin.left,right:r.right-origin.left,
            top:r.top-origin.top,bottom:r.bottom-origin.top});
        }
      }
      return rows;
    });
    cues.forEach((cue,i)=>{
      const nodes=Array.from(cue.querySelectorAll<HTMLElement>(".veil-line"));
      const rows=bounds[i]!;
      for(const extra of nodes.slice(rows.length))extra.remove();
      rows.forEach((r,j)=>{
        const line=nodes[j]??document.createElement("span");
        if(!nodes[j]){
          line.className="veil-line";
          line.setAttribute("aria-hidden","true");
          cue.append(line);
        }
        line.style.left=r.left+"px";
        line.style.top=r.top+"px";
        line.style.width=(r.right-r.left)+"px";
        line.style.height=(r.bottom-r.top)+"px";
      });
    });
  };
}
