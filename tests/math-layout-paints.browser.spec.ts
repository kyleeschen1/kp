import {test,expect,type Page} from "@playwright/test";
import {visit,capture,scrub} from "./math-layout-study.ts";

async function compare(page:Page){
  return page.locator(".paints").evaluate(parent=>{
    const html=parent.querySelector<HTMLElement>(".paint-plane.html")!;
    const drawing=parent.querySelector<HTMLElement>(".paint-plane.svg")!;
    type Pt={x:number;y:number};
    const local=(host:HTMLElement,p:Pt)=>{
      const rect=host.getBoundingClientRect();
      return {x:p.x-rect.left,y:p.y-rect.top};
    };
    const diff=(a:Pt,b:Pt)=>Math.hypot(a.x-b.x,a.y-b.y);
    const pins=(host:HTMLElement)=>[...host.querySelectorAll<HTMLButtonElement>(".paint-hit:not([hidden])")]
      .map(b=>{
        const r=b.getBoundingClientRect();
        return {p:local(host,{x:r.x+r.width/2,y:r.y+r.height/2}),id:b.dataset["occurrence"]};
      });
    const hp=pins(html),sp=pins(drawing);
    const marks=[...drawing.querySelectorAll<SVGGraphicsElement>("[data-instance]")];
    const plane=html.parentElement!.getBoundingClientRect();
    let baseline=0,drift=0,bar=0,clipped=0;
    for(const m of marks){
      const id=m.dataset["instance"];
      const other=html.querySelector<HTMLElement>('[data-instance="'+id+'"]')!;
      if(m.getAttribute("opacity")!==other.style.opacity&&
         Math.abs(Number(m.getAttribute("opacity"))-Number(other.style.opacity))>.00001)
        throw new Error("Opacity disagrees for "+id);
      if(m.getAttribute("opacity")==="0")continue;
      const ar=m.getBoundingClientRect(),br=other.getBoundingClientRect();
      if(m instanceof SVGTextElement){
        const pin=other.querySelector("i")!.getBoundingClientRect();
        const a=local(drawing,m.getStartPositionOfChar(0).matrixTransform(m.getScreenCTM()!));
        const b=local(html,{x:pin.x,y:pin.bottom});
        baseline=Math.max(baseline,Math.abs(a.y-b.y));
        drift=Math.max(drift,diff(a,b));
        const range=document.createRange();
        range.selectNodeContents(other.lastChild!);
        const r=range.getBoundingClientRect();
        if(r.left<plane.left-.1||r.right>plane.right+.1||r.top<plane.top-.1||r.bottom>plane.bottom+.1)clipped++;
      }else{
        bar=Math.max(diff(local(drawing,ar),local(html,br)),Math.abs(ar.width-br.width),Math.abs(ar.height-br.height));
      }
      const frame=drawing.parentElement!.getBoundingClientRect();
      if(ar.left<frame.left-.1||ar.right>frame.right+.1||ar.top<frame.top-.1||ar.bottom>frame.bottom+.1)clipped++;
    }
    const targets=hp.map((h,i)=>h.id===sp[i]?.id?diff(h.p,sp[i]!.p):Infinity);
    return {count:marks.length,html:html.querySelectorAll("[data-instance]").length,
      baseline,drift,bar,clipped,hit:Math.max(...targets),branches:hp.length};
  });
}

test("one prepared sample aligns flat HTML with the retained SVG baseline and hits",async({page},info)=>{
  await visit(page,"two-paints&at=910");
  const targets=page.locator(".paint-hit:not([hidden])");
  const start=await page.locator(".html [data-instance]").first().elementHandle();
  let baseline=0,drift=0,bar=0,hit=0,clipped=0;
  const at=(p:number)=>scrub(page,p,".timeline input");
  for(const width of [1260,375]){
    await page.setViewportSize({width,height:910});
    for(const p of [0,125,250,400,500,625,750,840,900,910,940,990,1000,910,0]){
      await at(p);
      const v=await compare(page);
      expect(v.count).toBe(15);
      expect(v.html).toBe(15);
      baseline=Math.max(baseline,v.baseline);
      drift=Math.max(drift,v.drift);
      bar=Math.max(bar,v.bar);
      hit=Math.max(hit,v.hit);
      clipped+=v.clipped;
      if(p===0)expect(v.branches).toBe(1);
      if(p===1000)expect(v.branches).toBe(2);
    }
    await at(910);
    await capture(page,info,"paints-"+width);
    expect(await page.locator(".stops button").evaluateAll(buttons=>buttons.every(b=>{
      const text=document.createRange();
      text.selectNodeContents(b);
      return text.getClientRects().length===1;
    }))).toBe(true);
  }
  console.log("PAINT FLAT",JSON.stringify({baseline,drift,bar,hit,clipped}));
  expect(Math.max(baseline,drift,bar,hit)).toBeLessThan(.5);
  expect(clipped).toBe(0);
  await at(1000);
  await targets.first().click();
  await expect(page.locator("#pick")).toContainText("First a");
  await targets.last().press("Space");
  await expect(page.locator("#pick")).toContainText("Second a");
  await page.locator(".timeline .reverse").click();
  await expect.poll(async()=>Number(await page.locator(".timeline input").inputValue())).toBeLessThan(1000);
  await at(0);
  expect(await start!.evaluate(n=>n.isConnected)).toBe(true);
  await expect(targets).toHaveCount(2);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(targets).toHaveCount(0);
});

const pool=(page:Page)=>page.evaluate(async path=>{
  const {inspectKpWebglContextLeasePool}=await import(path);
  return inspectKpWebglContextLeasePool(document) as {active:number;waiting:number};
},"/src/rendering/webgl-context-lease-pool.ts");

// Trigger a paint and sample the color buffer in the same task. Waiting
// for another frame would allow the browser to discard the drawing buffer.
async function registration(page:Page,progress:number){
  return page.locator(".world").evaluate((world,v)=>{
    const range=document.querySelector<HTMLInputElement>(".timeline input")!;
    range.value=String(v);
    range.dispatchEvent(new Event("input",{bubbles:true}));
    const canvas=world.querySelector("canvas")!,gl=canvas.getContext("webgl2")!;
    const {width:w,height:h}=canvas,box=canvas.getBoundingClientRect();
    const buf=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    const centers=[{x:0,y:0,n:0},{x:0,y:0,n:0}];
    for(let i=0;i<buf.length;i+=4){
      const r=buf[i]!,g=buf[i+1]!;
      if(buf[i+3]!<220||Math.abs(r-g)<40)continue;
      const color=centers[r<g?0:1]!;
      color.x+=i/4%w+.5;
      color.y+=h-Math.floor(i/4/w)-.5;
      color.n++;
    }
    return [...world.querySelectorAll("button")].map((b,i)=>{
      const c=centers[i]!,r=b.getBoundingClientRect();
      const x=r.left+r.width/2,y=r.top+r.height/2;
      return {hidden:b.hidden,pixels:c.n,
        error:c.n&&!b.hidden?Math.hypot(x-box.left-c.x/c.n*box.width/w,y-box.top-c.y/c.n*box.height/h):null};
    });
  },progress);
}
test("projected labels meet real WebGL pixels, resolve occlusion and release the camera",async({page},info)=>{
  await visit(page,"two-paints&at=1000");
  const panel=page.locator(".camera"),open=panel.locator("button").first();
  const markers=panel.locator(".world button:not([hidden])");
  const status=(s:string)=>expect(panel).toHaveAttribute("data-camera",s);
  expect((await pool(page)).active).toBe(0);
  await open.click();
  await expect(panel).not.toHaveAttribute("data-camera","loading");
  const seen=await panel.getAttribute("data-camera");
  console.log("PAINT CAMERA",seen,await panel.locator(".camera-note").innerText());
  test.skip(seen==="unavailable","This browser cannot create a WebGL 2 context. The flat comparison runs separately.");
  await status("ready");
  expect((await pool(page)).active).toBe(1);
  const errors:number[]=[];
  for(const name of ["Front","Turn","Edge on"]){
    await panel.getByRole("button",{name,exact:true}).press("Enter");
    const edge=name==="Edge on";
    for(const width of [1260,375]){
      await page.setViewportSize({width,height:920});
      await panel.scrollIntoViewIfNeeded();
      await scrub(page,750,".timeline input");
      const air=await registration(page,910);
      console.log("PAINT IN FLIGHT",name,width,JSON.stringify(air));
      for(const h of air){
        expect(h.error).not.toBeNull();
        errors.push(h.error!);
      }
      const hits=await registration(page,1000);
      console.log("PAINT PIXELS",name,width,JSON.stringify(hits));
      expect(hits.map(h=>h.hidden)).toEqual([edge,false]);
      for(const hit of hits){
        if(hit.hidden){
          expect(hit.pixels).toBe(0);
          continue;
        }
        expect(hit.pixels).toBeGreaterThan(1000);
        expect(hit.error).not.toBeNull();
        errors.push(hit.error!);
      }
      if(name==="Turn"&&width===1260)await capture(page,info,"camera-turn");
      if(edge&&width===375)await capture(page,info,"camera-edge");
    }
  }
  expect(Math.max(...errors)).toBeLessThan(.5);
  await expect(markers).toHaveCount(1);
  await expect(page.locator(".paint-hit:not([hidden])")).toHaveCount(4);
  await expect(panel).toContainText("First a is behind");
  await page.locator(".html .paint-hit").first().click();
  await expect(page.locator("#pick")).toContainText("First a");
  await markers.click();
  await expect(page.locator("#pick")).toContainText("Second a");
  await open.click();
  await status("closed");
  expect((await pool(page)).active).toBe(0);
  await open.click();
  await status("ready");
  await page.locator(".world canvas").evaluate((c:HTMLCanvasElement)=>{
    c.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext();
  });
  await status("lost");
  expect((await pool(page)).active).toBe(0);
  await open.click();
  await status("ready");
  await page.evaluate(()=>{
    Object.defineProperty(document,"hidden",{value:true,configurable:true});
    document.dispatchEvent(new Event("visibilitychange"));
    Reflect.deleteProperty(document,"hidden");
  });
  await status("hidden");
  expect((await pool(page)).active).toBe(0);
  await open.click();
  await status("ready");
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true})));
  await status("hidden");
  expect((await pool(page)).active).toBe(0);
  await open.click();
  await status("ready");
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(page.locator(".world canvas")).toHaveCount(0);
  expect(await pool(page)).toMatchObject({active:0,waiting:0});
});
test("an unavailable camera leaves the two flat readings and their controls intact",async({page})=>{
  await page.addInitScript(()=>{
    HTMLCanvasElement.prototype.getContext=new Proxy(HTMLCanvasElement.prototype.getContext,{
      apply(target,self,args){return args[0]==="webgl2"?null:Reflect.apply(target,self,args);}
    });
  });
  await visit(page,"two-paints",{built:true});
  await page.locator(".camera button").first().click();
  await expect(page.locator(".camera")).toHaveAttribute("data-camera","unavailable");
  await expect(page.locator(".world canvas")).toHaveCount(0);
  await scrub(page,1000,".timeline input");
  await expect(page.locator(".paint-hit:not([hidden])")).toHaveCount(4);
});
test("closing while camera code is loading cannot start a renderer later",async({page})=>{
  await visit(page,"two-paints");
  const button=page.locator(".camera button").first();
  const path="**/night/paint-webgl.ts*";
  let allow=()=>{};
  const blocked=new Promise<void>(done=>{allow=done;});
  await page.route(path,async route=>{await blocked;await route.continue();});
  const pending=page.waitForRequest(path);
  await button.click();
  await pending;
  await button.click();
  const finish=page.waitForResponse(path);
  allow();
  await finish;
  await page.evaluate(async path=>{await import(path);},"/src/experiments/math-layout/night/paint-webgl.ts");
  await expect(page.locator(".camera")).toHaveAttribute("data-camera","closed");
  expect(await pool(page)).toMatchObject({active:0,waiting:0});
  await expect(page.locator(".world canvas")).toHaveCount(0);
});
