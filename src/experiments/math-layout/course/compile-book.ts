import { LayoutGap } from "../layout-values.ts";
import { suggested,type LessonSource } from "./lesson.ts";
import { bookFrom } from "./lesson-pages.ts";
import { divisions,passes,type PreparedBook } from "./prepared-book.ts";

// Keep binary64 samples, including signed zero. The fixed little-endian
// format survives JSON round trips and avoids decimal re-parsing on seek.
export function compileBook(plan:LessonSource=suggested("drive","equation")):PreparedBook{
  const {pages,horizon,...opening}=bookFrom(plan);
  const traces:string[]=[];
  const snapshot=pages.map(({value,...page})=>{
    const data=new DataView(new ArrayBuffer(8*(divisions+1)));
    for(let i=0;i<=divisions;i++){
      const v=value(horizon*i/divisions);
      if(!Number.isFinite(v))throw new LayoutGap(page.id,"Cannot prepare a nonfinite value.");
      data.setFloat64(8*i,v,true);
    }
    // Differences of smooth traces have many repeating high bytes.
    // Keep byte positions together so gzip can find those runs.
    for(let pass=0;pass<passes;pass++)for(let i=data.byteLength-8;i>0;i-=8)
      data.setBigUint64(i,data.getBigUint64(i,true)-data.getBigUint64(i-8,true),true);
    const planes=new Uint8Array(data.byteLength);
    for(let i=0;i<=divisions;i++)for(let byte=0;byte<8;byte++)
      planes[byte*(divisions+1)+i]=data.getUint8(i*8+byte);
    const encoded=btoa(String.fromCharCode(...planes));
    // Multiple lesson steps can discuss the very same displacement.
    const duplicate=traces.indexOf(encoded);
    const trace=duplicate===-1?traces.push(encoded)-1:duplicate;
    return {...page,trace};
  });
  return {format:"spring.1",horizon,...opening,pages:snapshot,traces};
}
