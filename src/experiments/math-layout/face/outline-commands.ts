import {LayoutGap} from "../layout-values.ts";
import {outline} from "./outlines.ts";

const arity={M:2,L:2,C:6,H:1,V:1,Z:0} as const;
export type Segment={op:keyof typeof arity;points:number[]};

// The extracted subset uses absolute commands with all control points
// written out. A new command needs explicit contour and topology handling.
export function commands(id:string){
  const path=outline(id,id),segments:Segment[]=[];
  let at=0;
  const token=/([A-Za-z])|(-?(?:\d+\.)?\d+)/y;
  function read(){
    while(at<path.length&&/[\s,]/.test(path[at]!))at++;
    token.lastIndex=at;
    const match=token.exec(path);
    if(!match)throw new LayoutGap(id,"Expected a path component at "+at);
    at=token.lastIndex;
    return match[0];
  }
  while(at<path.length){
    const start=at,first=read();
    let op=first;
    if(!/^[A-Za-z]$/.test(first)){
      // SVG permits repeated parameter lists. Additional coordinates
      // after a moveto are lines, not the start of new contours.
      const previous=segments.at(-1)?.op;
      if(!previous||previous==="Z")throw new LayoutGap(id,"Unattached outline coordinate.");
      op=previous==="M"?"L":previous;
      at=start;
    }
    if(op!=="M"&&op!=="L"&&op!=="C"&&op!=="H"&&op!=="V"&&op!=="Z")
      throw new LayoutGap(id,"Unsupported outline operation "+op);
    const points=Array.from({length:arity[op]},()=>Number(read()));
    if(!points.every(Number.isFinite))throw new LayoutGap(id,"Missing control point.");
    segments.push({op,points});
  }
  return segments;
}
