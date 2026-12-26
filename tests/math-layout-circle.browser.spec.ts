import {test,expect,type Page} from "@playwright/test";
import {plates} from "../src/experiments/math-layout/circle/model.ts";

const url="/experiments/math-layout/circle.html";
async function settle(page:Page){
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(requestAnimationFrame);
  });
}
test("circle layout studio reads four editions at desktop and phone widths",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(url);
  const wide:string[]=[];
  for(const [width,height] of [[1360,900],[390,844],[320,738]] as const){
    await page.setViewportSize({width,height});
    for(const id of plates){
      await page.locator(`nav a[href="#${id}"]`).click();
      await expect(page.locator("#"+id)).toBeVisible();
      await settle(page);
      if(id==="wave"){
        const labels=await page.locator("#wave svg.plate:visible .wave-label text").evaluateAll(nodes=>nodes.map(n=>{
          const b=n.getBoundingClientRect();
          return [n.textContent,b.left>=0&&b.right<=innerWidth];
        }));
        expect(labels).toEqual(["0°","90°","180°","270°","360°"].map(v=>[v,true]));
      }
      await page.screenshot({path:info.outputPath(id+width+".png"),fullPage:true});
      const extra=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      if(extra>1)wide.push(id+" "+width+" +"+extra);
      await expect(page.locator("article:visible")).toHaveCount(1);
      await expect(page.locator("#angle")).toHaveValue("137");
    }
  }
  expect(wide).toEqual([]);
  expect(errors).toEqual([]);
});
test("circle layout studio carries the angle through each discovery and direct entry",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(url+"?angle=35#shadows");
  const action=page.locator("article:visible .action");
  const slider=page.locator("#angle");
  await action.click();
  await expect(slider).toHaveValue("145");
  await page.locator("#next").click();
  await expect(page.locator("#measure")).toBeVisible();
  await expect(slider).toHaveValue("145");
  await action.click();
  await expect(page.locator("#measure [data-val=radians]")).toHaveText("1.000");
  await page.reload();
  await expect(page.locator("#measure [data-val=radians]")).toHaveText("1.000");
  await page.locator("nav a[href='#wave']").click();
  await action.click();
  await expect(slider).toHaveValue("360");
  await page.locator("nav a[href='#powers']").click();
  await action.click();
  await expect(page.locator(".period")).toHaveText("Back at 1 after 5 steps.");
  await page.keyboard.press("ArrowLeft");
  await expect(slider).toHaveValue("143");
});

test("circle layout studio drag, playback, reversal by hand and interruption share a single angle",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.setViewportSize({width:1200,height:800});
  await page.goto(url);
  await settle(page);
  const slider=page.locator("#angle");
  const area=(await page.locator("#shadows .plate").boundingBox())!;
  const unit=area.width/544,x=area.x+unit*253,y=area.y+unit*253;
  await page.mouse.move(x,y-190*unit);
  await page.mouse.down();await page.mouse.move(x-190*unit,y);await page.mouse.up();
  expect(Number(await slider.inputValue())).toBeCloseTo(180,0);
  await page.locator("nav a[href='#measure']").click();
  await page.locator("#measure button").click();
  await expect(page.locator("#measure .tangent")).not.toHaveAttribute("d","");
  await page.locator("#measure button").click();
  await expect(page.locator("#measure button")).toContainText("Resume");
  const freeze=await slider.inputValue();
  await settle(page);expect(await slider.inputValue()).toBe(freeze);
  await page.screenshot({path:info.outputPath("string.png")});
  await page.locator("#measure button").click();
  await expect(page.locator("#measure button")).toContainText("Wrap");
  await expect(page.locator("#measure [data-val=radians]")).toHaveText("1.000");
  await page.locator("#next").click();
  await page.locator("#wave button").click();
  await expect(page.locator("#wave button")).toContainText("Pause");
  await slider.fill("201.5");
  await settle(page);
  await expect(slider).toHaveValue("201.5");
  await page.locator("#next").click();
  await page.locator("#powers button").click();
  await expect(page.locator(".period")).toHaveText("Step 1");
  await expect(page.locator("#powers .lace")).toHaveAttribute("d",/^M[^L]+L[^L]+$/);
  await expect(page.locator(".period")).toHaveText("Back at 1 after 5 steps.",{timeout:7000});
  await page.screenshot({path:info.outputPath("star.png")});
  await page.goBack();
  await expect(page.locator("#wave")).toBeVisible();
  await expect(slider).toHaveValue("201.5");
  expect(errors).toEqual([]);
});

test("built circle illustrations remain readable without scripts",async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  try{
    await page.goto("http://127.0.0.1:4218"+url);
    await expect(page.locator("article:visible")).toHaveCount(4);
    await expect(page.locator(".plate:visible")).toHaveCount(4);
    await expect(page.locator("button:visible")).toHaveCount(0);
  }finally{await page.close();}
});
