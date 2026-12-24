import {test,expect} from "@playwright/test";
import { capture } from "./math-layout-study.ts";

const url="/experiments/math-layout/passage.html";
test("the composition article is a complete static edition without script",async({browser},info)=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:900,height:900}});
  try{
    const page=await context.newPage();
    const blocked:string[]=[];
    page.on("request",req=>{if(/katex|mathjax/i.test(req.url()))blocked.push(req.url());});
    await page.goto("http://127.0.0.1:4218"+url);
    await expect(page.getByRole("heading",{name:"One input, two places"})).toBeVisible();
    await expect(page.locator(".statement math")).toHaveCount(5);
    await expect(page.locator('.statement svg[aria-hidden=true]')).toHaveCount(5);
    await expect(page.locator("#argument math")).toHaveText(["f(g(x))","g(x)2+g(x)","(x+1)2+(x+1)"]);
    await expect(page.locator("#check strong")).toHaveText(["12","7"]);
    await capture(page,info,"paper");
    await capture(page,info,"narrow-paper",350);
    await page.emulateMedia({media:"print"});
    await expect(page.locator("nav")).toBeHidden();
    for(const row of await page.locator("[data-state]").all())await expect(row).toBeVisible();
    expect(blocked).toEqual([]);
  }finally{await context.close();}
});
