import {test,expect} from "@playwright/test";
import {lesson,capture,scrub} from "./math-layout-course.ts";

test("three scales use one pose while a separate replay and pin retain their own moment",async({page},info)=>{
  const root=await lesson(page,"scales&at=320",1190,true);
  const live="#live input",other="#replay input";
  const counter=root.locator("#samples");
  await expect(counter).toHaveAttribute("data-main","1");
  const frames=()=>root.locator(".whole svg,.mini svg,.lens svg").evaluateAll(vs=>vs.map(v=>[...v.querySelectorAll("path")].map(p=>
    ["data-occurrence","transform","opacity","visibility"].map(key=>p.getAttribute(key)))));
  const inside=async()=>{
    const [small,main,large]=await frames();
    expect(main).toEqual(small);
    expect(main).toEqual(large);
    const target=root.locator(".lens path.target");
    await expect(target).toHaveAttribute("visibility","visible");
    await expect(target).toBeVisible();
    const pieces=root.locator(".lens path[visibility=visible]:visible");
    expect(await pieces.evaluateAll(ps=>ps.every(p=>{
      const a=p.getBoundingClientRect(),b=p.closest("svg")!.getBoundingClientRect();
      return Math.max(b.left-a.left,b.top-a.top,a.right-b.right,a.bottom-b.bottom)<.01;
    }))).toBe(true);
    expect(await target.evaluate(p=>{
      const a=p.getBoundingClientRect(),b=p.closest("svg")!.getBoundingClientRect();
      return Math.max(b.left-a.left,b.top-a.top,a.right-b.right,a.bottom-b.bottom);
    })).toBeLessThan(0);
  };
  await inside();
  const first=await frames();
  await expect(root.locator(".lens .target")).toHaveAttribute("data-part","call.1");
  await capture(page,info,"five-views");
  await scrub(page,630,live);
  await expect(counter).toHaveAttribute("data-main","2");
  await root.locator("#pin").click();
  const pin=root.locator(".fixed");
  await expect(pin.locator("math")).toHaveText("g(x)2+g(x)");
  const saved=await pin.innerHTML();
  await root.locator("#match").click();
  await expect(page.locator(other)).toHaveValue("630");
  await scrub(page,320,live);
  expect(await frames()).toEqual(first);
  await root.locator("#speed").selectOption("2");
  await expect(page.locator(other)).toHaveValue("630");
  await root.locator("#replay .play").click();
  await expect.poll(async()=>Number(await page.locator(other).inputValue())).toBeGreaterThan(645);
  await root.locator("#replay .reverse").click();
  await expect(page.locator(other)).toHaveValue("0");
  expect(await frames()).toEqual(first);
  await root.locator("#use").selectOption({index:0});
  await expect(root.locator(".lens .target")).toHaveAttribute("data-part","call.0");
  await root.locator("#zoom").selectOption("2.55");
  await root.locator("#size").selectOption("46");
  await expect(counter).toHaveAttribute("data-main","3");
  await page.setViewportSize({width:360,height:756});
  for(const t of [0,350,500,730,1000,0]){
    await scrub(page,t,live);await inside();
  }
  await root.locator("#order").selectOption("gf");
  await expect(root.locator("#difference")).toContainText("other order");
  await scrub(page,1000,live);
  await inside();
  expect(await pin.innerHTML()).toBe(saved);
  await capture(page,info,"old-pin-phone");
  await root.locator("#pin").click();
  await expect(pin.locator("math")).toHaveText("(x2+x)+1");
  await expect(pin).toHaveAttribute("data-order","gf");
  await page.emulateMedia({reducedMotion:"reduce"});
  await root.locator("#live .reverse").click();
  await expect(page.locator(live)).toHaveValue("500");
  await expect(page.locator(other)).toHaveValue("0");
});
