import { LayoutGap } from "../layout-values.ts";
import type { LessonBook,LessonPage } from "./lesson-reader.ts";

export const divisions=1000,passes=4;
type PreparedPage=Omit<LessonPage,"value">&{trace:number};
export type PreparedBook=Omit<LessonBook,"pages">&{
  format:"spring.1";pages:readonly PreparedPage[];traces:readonly string[];
};

function decode(s:string){
  const size=(divisions+1)*8;
  if(s.length!==4*Math.ceil(size/3))throw new LayoutGap("trace","Expected a full series of 1001 samples.");
  let binary:string;
  try {binary=atob(s);}catch{throw new LayoutGap("trace","Rebuild the damaged series.");}
  if(binary.length!==size)throw new LayoutGap("trace","Expected 1001 binary64 samples.");
  const view=new DataView(new ArrayBuffer(size));
  for(let i=0;i<=divisions;i++)for(let byte=0;byte<8;byte++)
    view.setUint8(i*8+byte,binary.charCodeAt(byte*(divisions+1)+i));
  // Prefix sums of unsigned words wrap modulo 2^64, the exact inverse
  // of the build filter. No floating-point arithmetic touches the values.
  for(let pass=0;pass<passes;pass++)for(let i=8;i<size;i+=8)
    view.setBigUint64(i,view.getBigUint64(i,true)+view.getBigUint64(i-8,true),true);
  const samples=new Float64Array(divisions+1);
  for(let i=0;i<samples.length;i++){
    const value=view.getFloat64(i*8,true);
    if(!Number.isFinite(value))throw new LayoutGap("trace","Every sample must be finite.");
    samples[i]=value;
  }
  return samples;
}

// The payload is a build-owned module with already projected formulas.
// Reader links can select a sample and step, never supply page contents.
export function openPrepared(payload:PreparedBook,search=new URLSearchParams()){
  const {title,intro,horizon}=payload;
  if(payload.format!=="spring.1"||!payload.pages.length||!Number.isFinite(horizon)||horizon<=0)
    throw new LayoutGap("lesson","Rebuild the prepared spring lesson.");
  const raw=search.get("at"),at=raw===null?payload.at:Number(raw);
  if(search.getAll("at").length>1||raw!==null&&!/^\d{1,4}$/.test(raw)||!Number.isInteger(at)||at<0||at>divisions)
    throw new LayoutGap("at","Choose a position from 0 to 1000.");
  const traces=payload.traces.map(decode);
  const ids=new Set<string>();
  const pages=payload.pages.map(({trace,...page})=>{
    const series=traces[trace];
    if(!series||!Number.isInteger(trace))throw new LayoutGap(page.id,"No samples for this page.");
    if(!page.id||ids.has(page.id))throw new LayoutGap("step","Supply distinct lesson steps.");
    ids.add(page.id);
    return {...page,value(t:number){
      // The reader and graph use the same discrete clock. Refuse invented
      // in-between samples if a future consumer changes its resolution.
      const exact=t*divisions/horizon,index=Math.round(exact);
      if(!Number.isFinite(t)||t<0||t>horizon||Math.abs(exact-index)>1e-8)
        throw new LayoutGap("time","Use a prepared reading on the lesson clock.");
      return series[index]!;
    }};
  });
  const step=search.get("step")??pages[0]!.id;
  const first=pages.findIndex(p=>p.id===step);
  if(search.getAll("step").length>1||first<0)throw new LayoutGap("step","Choose one of the prepared steps.");
  const book:LessonBook={title,intro,horizon,at,pages};
  return {book,first};
}
