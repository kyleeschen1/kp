import {test,expect} from "@playwright/test";
import {scrub} from "./math-layout-study.ts";

const host="http://127.0.0.1:4218/experiments/math-layout/passage.html";
const proof="#check .runner input";
test("one input drives the worked equation, two graph points, trace, condition and links",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.setViewportSize({width:1080,height:1000});
  await page.goto(host+"#check");
  const sheet=page.locator("#check");
  const field=page.locator("#argument-value");
  await expect(field).toHaveValue("2");
  await expect(sheet.locator(".numerical math")).toHaveText("f(g(2))=32+3=12");
  await expect(sheet.locator(".values b")).toHaveText(["2","3","9","12"]);
  await scrub(page,0,proof);
  const ink=async()=>sheet.locator(".numerical [data-value]").evaluateAll(nodes=>nodes.map(n=>[n.getAttribute("data-value"),getComputedStyle(n).fill]));
  const start=await ink();
  await scrub(page,1000,proof);
  await expect(sheet.locator("[data-instruction][data-active]")).toContainText("const t");
  await expect(sheet.locator(".follow").first()).toHaveAttribute("stroke-dashoffset","0");
  await expect(sheet.locator(".follow").last()).toHaveAttribute("stroke-dashoffset","1");
  expect(await ink()).not.toEqual(start);
  await sheet.locator(".numerical").scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath("numeric.png")});
  await scrub(page,2000,proof);
  const atSquare=await ink();
  await scrub(page,3000,proof);
  await expect(sheet.locator(".follow").last()).toHaveAttribute("stroke-dashoffset","0");
  await sheet.locator('[data-instruction="square"]').click();
  expect(await ink()).toEqual(atSquare);
  await expect(page.locator(proof)).toHaveValue("2000");
  const code=sheet.locator("code");
  const chosen=await code.evaluate(el=>{
    const selection=document.getSelection()!;
    selection.removeAllRanges();
    const range=document.createRange();
    range.selectNodeContents(el);
    selection.addRange(range);
    return selection.toString();
  });
  expect(chosen).toContain("\n  const square = t * t;\n");
  for(const x of [-4,-3,-2,-1,0,1,2,3,4,5]){
    await field.evaluate((el:HTMLSelectElement,x)=>{
      el.value=String(x);
      el.dispatchEvent(new Event("change"));
    },x);
    const t=x+1,result=t*t+t;
    const n=(v:number)=>String(v).replace("-","−");
    await expect(sheet.locator(".values b")).toHaveText([x,t,t*t,result].map(n));
    await expect(sheet.locator(".pair-graphs figcaption")).toHaveText([`g(${n(x)}) = ${n(t)}`,`f(${n(t)}) = ${n(result)}`]);
    await expect(sheet.locator("[data-rule=f] circle")).toHaveAttribute("data-input",String(t));
    await expect(sheet.locator("[data-rule=f] circle")).toHaveAttribute("data-output",String(result));
    await expect(sheet.locator("#trace-code")).toHaveAttribute("href","course.html?view=code&x="+x);
    await expect(page.locator("footer a")).toHaveAttribute("href","course.html?view=substitute&order=gf&x="+x);
    await expect(page.locator("#conditions tbody tr").first()).toHaveAttribute("data-input",String(x));
    await expect(page.locator("#argument")).toHaveAttribute("data-revision","composition.fg.1.x"+x);
    await expect(page.locator(proof)).toHaveValue("2000");
    expect(await page.evaluate(()=>document.getSelection()?.toString())).toBe(chosen);
  }
  await page.locator("footer a").click();
  await expect(page.locator("#trial")).toHaveValue("5");
  await expect(page.locator("#gf td").last()).toHaveText("31");
  await page.goto(host+"?x=-4#check");
  await page.locator("footer a").click();
  await expect(page.locator("#trial")).toHaveValue("-4");
  await expect(page.locator("#fg td").last()).toHaveText("6");
  expect(errors).toEqual([]);
});

test("paper and close-up share a revision but have separate time and selection",async({page},info)=>{
  await page.setViewportSize({width:1460,height:1050});
  await page.goto(host+"?x=-2&edition=compare#check");
  const dialog=page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const still=dialog.locator(".still"),child=dialog.locator(".close-up");
  for(const scope of [still,child]){
    await expect(scope.locator(".trial-sheet")).toHaveAttribute("data-revision","composition.fg.1.x-2");
    await expect(scope.locator(".numerical math")).toHaveText("f(g(−2))=(−1)2+(−1)=0");
    await expect(scope.getByRole("img")).toHaveCount(2);
    await expect(scope.locator(".values b")).toHaveText(["−2","−1","1","0"]);
  }
  const before=await still.innerHTML();
  await child.getByRole("button",{name:"Add one"}).click();
  await expect(child.locator(".values [data-active] b")).toHaveText("−1");
  await expect(still.locator(".play")).toHaveCount(0);
  expect(await still.innerHTML()).toBe(before);
  const rects=await dialog.locator(".pair-graphs").evaluateAll(es=>es.map(n=>n.getBoundingClientRect().toJSON()));
  expect(rects[0].right).toBeLessThan(rects[1].left);
  expect(rects[0].y).toBe(rects[1].y);
  const lines=await dialog.locator(".trace").evaluateAll(es=>es.map(n=>n.getBoundingClientRect().top));
  expect(lines[0]).toBe(lines[1]);
  await page.screenshot({path:info.outputPath("two-editions.png")});
  await page.keyboard.press("Escape");
  await expect(page.locator(proof)).toHaveValue("0");
  await expect(page.getByRole("button",{name:"Compare with paper"})).toBeFocused();
  await page.setViewportSize({width:355,height:760});
  await page.getByRole("button",{name:"Close-up"}).click();
  await expect(dialog.locator(".still")).toHaveCount(0);
  await expect(dialog.locator(".values b")).toHaveText(["−2","−1","1","0"]);
  await dialog.locator(".pair-graphs").scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath("closer-phone.png")});
  await page.addStyleTag({content:"html { font-size: 19px }"});
  expect(await dialog.evaluate(d=>d.scrollWidth-d.clientWidth)).toBeLessThanOrEqual(1);
  await child.getByRole("button",{name:"Return",exact:true}).click();
  await expect(child.locator("code")).toContainText("return square + t;");
  await page.keyboard.press("Escape");
  await expect(page.locator(proof)).toHaveValue("0");
  await page.emulateMedia({media:"print"});
  for(const selector of ["#check .runner",".trial-controls",".underlay"])await expect(page.locator(selector)).toBeHidden();
  await expect(page.locator("#check .pair-graphs svg").first()).toBeVisible();
  await expect(page.locator("#check code")).toBeVisible();
  await expect(page.locator("#check .values b")).toHaveText(["−2","−1","1","0"]);
});

test("both equations clear the return bar when using the paired desktop controls",async({page},info)=>{
  const dialog=page.getByRole("dialog");
  const samples=[];
  for(const [width,height,signed] of [[1460,1050,false],[1280,900,false],[1440,900,true]] as const){
    await page.setViewportSize({width,height});
    const source=signed?"x=-3&square=explain":"x=-2";
    await page.goto(host+"?"+source+"&edition=compare#check");
    await dialog.getByRole("button",{name:signed?"Multiply":"Add one"}).click();
    await page.evaluate(()=>document.fonts.ready);
    const fit=await dialog.evaluate(d=>{
      // With the final controls fully in view, both columns still have to
      // explain the highlighted value above without the header covering ink.
      d.scrollTop=d.scrollHeight;
      const bar=d.querySelector("header")!.getBoundingClientRect().bottom;
      const space=[...d.querySelectorAll("h3,.numerical svg")].map(node=>node.getBoundingClientRect().top-bar);
      const ink=d.querySelector(".runner .evaluating svg")!.getBoundingClientRect();
      const clock=d.querySelector(".runner .timeline")!.getBoundingClientRect();
      const bottom=d.querySelector(".close-up .runner")!.getBoundingClientRect().bottom;
      return {space,controls:d.getBoundingClientRect().bottom-bottom,gutter:clock.left-ink.right,overflow:d.scrollWidth-d.clientWidth};
    });
    samples.push({width,...fit});
    await page.screenshot({path:info.outputPath("paired-"+width+".png")});
  }
  for(const fit of samples){
    expect(fit.space,JSON.stringify(samples)).toHaveLength(4);
    expect(Math.min(...fit.space,fit.controls,fit.gutter),JSON.stringify(samples)).toBeGreaterThan(0);
    expect(fit.overflow).toBeLessThanOrEqual(1);
  }
});

test("a zero check names the accidental match and list mode offers a still reading",async({page})=>{
  await page.goto(host+"?x=0&motion=paper#scope");
  await expect(page.getByRole("dialog")).toContainText("happen to agree");
  await page.keyboard.press("Escape");
  await expect(page.locator("#check .play")).toBeHidden();
  await expect(page.locator("#check .values b")).toHaveText(["0","1","1","2"]);
  await page.goto(host+"?x=9#check");
  await expect(page.locator("#argument-value")).toHaveValue("2");
  await expect(page.locator("#check [role=status]")).toContainText("whole number");
});
