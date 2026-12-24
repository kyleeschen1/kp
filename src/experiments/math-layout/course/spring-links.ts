export const systems=[["spring","Free motion"],["loss","Damping"],["drive","Periodic drive"],["modes","Coupled masses"]] as const;
export function springLinks(host:HTMLElement,search:URLSearchParams){
  host.className="controls spring-links";
  const links=systems.map(([key,title])=>{
    const a=document.createElement("a");a.textContent=title;
    host.append(a);
    if(key===search.get("view"))a.setAttribute("aria-current","page");
    return {key,a};
  });
  return (current:string)=>{
    for(const {a,key} of links){
      const next=new URLSearchParams(current);
      next.set("view",key);
      if(key!=="spring")next.delete("role");
      a.href="?"+next;
    }
  };
}
