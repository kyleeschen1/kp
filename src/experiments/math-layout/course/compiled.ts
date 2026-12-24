import "../night/night.css";
import "./course.css";
import { LayoutGap } from "../layout-values.ts";
import { readBook } from "./lesson-reader.ts";
import { openPrepared } from "./prepared-book.ts";

const host=document.querySelector<HTMLElement>("#book")!;
const link=document.querySelector<HTMLAnchorElement>("#bookmark")!;
let reader:ReturnType<typeof readBook>|undefined,retired=false;

async function open(){
  const data=(await import("virtual:kp-spring-lesson")).default;
  if(retired)return;
  const {book,first}=openPrepared(data,new URLSearchParams(location.search));
  reader=readBook(host,book,first,(id,at)=>{
    link.href="?"+new URLSearchParams({step:id,at:String(at)});
  });
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)reader?.pause();});
window.addEventListener("pagehide",event=>{
  if(event.persisted)return reader?.pause();
  retired=true;reader?.dispose();reader=undefined;
});
open().catch((error:unknown)=>{
  link.hidden=true;
  host.setAttribute("role","alert");
  host.textContent=error instanceof LayoutGap?error.path+" · "+error.message:"Unable to open the prepared lesson.";
}).finally(()=>host.setAttribute("aria-busy","false"));
