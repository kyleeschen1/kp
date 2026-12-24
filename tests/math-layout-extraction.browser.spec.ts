import {test,expect,type Page} from "@playwright/test";
import {capture,scrub,visit} from "./math-layout-study.ts";

async function compare(page:Page,after:boolean){
  const shown=await page.locator(".source").evaluate(node=>{
    const rect=node.getBoundingClientRect();
    const ch=document.querySelector(".measure")!.getBoundingClientRect().width/10;
    const code=node.querySelector("code")!.getBoundingClientRect();
    const em=parseFloat(getComputedStyle(node.querySelector("code")!).fontSize);
    const rows:string[][]=[];
    for(const token of node.querySelectorAll<HTMLSpanElement>("span")){
      if(token.style.clipPath.includes("100%"))continue;
      const box=token.getBoundingClientRect();
      if(box.left<rect.left-.5||box.right>rect.right+.5||box.bottom>rect.bottom+.5)throw Error("overflow "+token.textContent);
      const x=Math.round((box.left-code.left)/ch),y=Math.round((box.top-code.top-em*.25)/(2.25*em));
      const row=rows[y]??=[];
      const s=token.textContent!;
      for(let i=0;i<s.length;i++){
        if(row[x+i])throw Error("overlap "+s);
        row[x+i]=s[i]!;
      }
    }
    return rows.map(row=>Array.from(row,x=>x??" ").join("")).join("\n");
  });
  expect(shown).toBe(await page.locator(".extract pre").nth(after?1:0).textContent());
}

test("pure extraction keeps a multiplication together through lift, binding, reindent and resize",async({page},info)=>{
  await visit(page,"syntax-to-code");
  const byId=(id:string)=>page.locator('[data-occurrence="'+id+'"]');
  const held=await byId("price").elementHandle();
  const seek=(v:number)=>scrub(page,v,".timeline input");
  await compare(page,false);
  for(const p of [1000,1500,2000,3000]){
    await seek(p);
    await capture(page,info,"code-"+p);
  }
  await compare(page,true);
  await expect(byId("subtotal.declaration")).toHaveText("subtotal");
  await expect(byId("subtotal.read")).toHaveText("subtotal");
  await page.getByText("24 columns",{exact:true}).click();
  await page.getByText("4 spaces").click();
  await compare(page,true);
  await page.locator(".reverse").click();
  await expect.poll(async()=>Number(await page.locator(".timeline input").inputValue())).toBeLessThan(3000);
  await seek(1500);
  await capture(page,info,"code-cross",365);
  for(const width of [320,365]){
    await page.setViewportSize({width,height:830});
    for(const p of [1180,1380,1500,1600,1750]){
      await seek(p);
      const prefix=await byId("total.assign").boundingBox();
      const price=await byId("price").boundingBox();
      const last=await byId("quantity").boundingBox();
      if(Math.abs(prefix!.y-price!.y)<prefix!.height)expect(price!.x).toBeGreaterThan(prefix!.x+prefix!.width);
      expect(last!.x+last!.width).toBeLessThan(width);
    }
  }
  await page.getByText("Fit",{exact:true}).click();
  await seek(0);
  await compare(page,false);
  await page.emulateMedia({reducedMotion:"reduce",colorScheme:"dark"});
  await page.getByRole("button",{name:"Bind",exact:true}).press("Enter");
  await page.getByText("12",{exact:true}).click();
  await expect(page.locator("#cost")).toContainText("36 + 5 = 41");
  await page.getByText("Getter",{exact:true}).click();
  await expect(page.locator("#why")).toContainText("order");
  await page.getByText("Name taken").click();
  await expect(page.locator("#why")).toContainText("fresh name");
  await compare(page,true);
  await capture(page,info,"code-mobile");
  expect(await held!.evaluate(n=>n.isConnected)).toBe(true);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(byId("price")).toHaveCount(0);
});
