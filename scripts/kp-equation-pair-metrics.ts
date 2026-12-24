import {writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {commands} from "../src/experiments/math-layout/face/outline-commands.ts";
import {lookup,face,type Depth} from "../src/experiments/math-layout/face/math-face.ts";

export const letters="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
type Point=readonly [number,number];
const mid=([x,y]:Point,[u,v]:Point):Point=>[(x+u)/2,(y+v)/2];

function sides(id:string){
  const rows=new Map<number,[number,number]>();
  function line([x,y]:Point,[u,v]:Point){
    for(let j=Math.ceil(Math.min(y,v)-.5);j<Math.max(y,v)-.5;j++){
      const crossing=x+(u-x)*(j+.5-y)/(v-y);
      const pair=rows.get(j);
      if(!pair)rows.set(j,[crossing,crossing]);
      else {pair[0]=Math.min(pair[0],crossing);pair[1]=Math.max(pair[1],crossing);}
    }
  }
  function cubic(a:Point,b:Point,c:Point,d:Point){
    // Bound the deviation from the chord by the control hull, including
    // cusps and horizontal/vertical turns, to a quarter of a design unit.
    const error=(x:number,y:number,z:number)=>Math.abs(2*y-x-z);
    if(Math.max(...([0,1] as const).map(i=>Math.max(error(a[i],b[i],c[i]),error(b[i],c[i],d[i]))))<=.25){
      line(a,d);return;
    }
    const ab=mid(a,b),bc=mid(b,c),cd=mid(c,d),m=mid(ab,bc),n=mid(bc,cd),p=mid(m,n);
    cubic(a,ab,m,p);cubic(p,n,cd,d);
  }
  let a:Point=[0,0],start=a;
  for(const {op,points:p} of commands(id)){
    const b:Point=op==="Z"?start:op==="H"?[p[0]!,a[1]]:op==="V"?[a[0],p[0]!]:[p.at(-2)!,p.at(-1)!];
    if(op==="M")start=b;
    else if(op==="C")cubic(a,[p[0]!,p[1]!],[p[2]!,p[3]!],b);
    else line(a,b);
    a=b;
  }
  return rows;
}

export function pairMetrics(level:Depth,target=face.constants.FractionRuleThickness/2){
  const variables=[...letters].map(char=>{
    const g=lookup(char,char,level);
    return {char,width:g.width*face.units,rows:sides(g.id)};
  });
  const changes:Record<string,number>={};
  let contacts=0;
  // An overhang by itself says nothing about the shape of the next
  // letter. Compare the closest occupied scanline of the two contours.
  for(const a of variables)for(const b of variables){
    let min=Infinity;
    for(const [y,[,right]] of a.rows){
      const next=b.rows.get(y);
      if(next)min=Math.min(min,a.width+next[0]-right);
    }
    if(min<0)contacts++;
    if(min<target)changes[a.char+b.char]=Math.ceil(target-min);
  }
  return {changes,contacts};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const data=([0,1,2] as const).map(level=>{
    const {changes,contacts}=pairMetrics(level);
    console.log({level,contacts,adjustments:Object.keys(changes).length,max:Math.max(0,...Object.values(changes))});
    return changes;
  });
  writeFileSync(new URL("../src/experiments/math-layout/face/variable-pairs.generated.json",import.meta.url),
    JSON.stringify(data,null,2)+"\n");
  // A full rule of clearance after the optional 16-unit reinforcement.
  const open=([0,1,2] as const).map(level=>pairMetrics(level,face.constants.FractionRuleThickness+16).changes);
  writeFileSync(new URL("../src/experiments/math-layout/face/open-pairs.generated.json",import.meta.url),
    JSON.stringify(open,null,2)+"\n");
}
