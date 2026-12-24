import { layout, LayoutGap, tableLabel, type Box } from "../layout.ts";

const content = [
  ["A","2","p","x"],
  ["B","100","q",{numerator:"a+b",denominator:"c"}],
  ["Longer row","7","r",{base:"y",sup:"2"}]
] as const;

export function tableContent(){
  return content.flatMap(([name,...values],row)=>[tableLabel(name,"name."+row),
    ...values.map((value,i)=>layout(value,"display","row."+row+"."+i))].map((box,col)=>({
      id:"row."+row+"."+col,box,row,col,alignment:col===0?"start":col===1?"end":"center"
    } as const)));
}
export type Cell=ReturnType<typeof tableContent>[number];
export type Point={x:number;y:number};
export type Positions=ReadonlyMap<string,Point>;
export const views=["original","insert","closed","transpose"] as const;
export type View=typeof views[number];
export const labels=["Start","Insert","Reserve","Close","Restore","Transpose"];

export function cellsIn(cells:Cell[],view:View){
  return cells.filter(c=>!(view==="original"&&c.col===2) && !(view==="closed"&&c.row===1)).map(c=>({
    ...c,
    line:view==="transpose"?c.col:c.row-(view==="closed"&&c.row>1?1:0),
    track:view==="transpose"?c.row:c.col-(view==="original"&&c.col>2?1:0)
  }));
}

export function lengths(width:number) {
  if (!(width>0 && Number.isFinite(width))) throw new LayoutGap("grid","A table needs a positive width.");
  const em=Math.min(27,width/12.5);
  return {width,em,gutter:em*.69,leading:em*.79,top:em*3.22,shelf:em*1.56,height:em*11.25};
}
export type Size=ReturnType<typeof lengths>;
const sum = (values:number[]) => values.reduce((a,b)=>a+b,0);

export function kpPositions(cells:Cell[],view:View,size:Size):Positions{
  const visible=cellsIn(cells,view);
  const {em,width,top,gutter,leading}=size;
  const tracks=(vertical:boolean,dimension:keyof Pick<Box,"width"|"rise"|"depth">)=>{
    const values:number[]=[];
    for(const {line,track,box} of visible){
      const k=vertical?line:track;
      values[k]=Math.max(values[k]??0,box[dimension]*em);
    }
    return values;
  };
  const widths=tracks(false,"width"),rises=tracks(true,"rise"),depths=tracks(true,"depth");
  const left=(width-sum(widths)-gutter*(widths.length-1))/2;
  return new Map(visible.map(({id,box,alignment,line,track})=>{
    const extra=widths[track]!-box.width*em;
    const x=left+sum(widths.slice(0,track))+track*gutter+
      (alignment==="start"?0:alignment==="end"?extra:extra/2);
    const y=top+sum(rises.slice(0,line+1))+sum(depths.slice(0,line))+line*leading-box.rise*em;
    return [id,{x,y}];
  }));
}

function get(map:Positions,id:string) {
  const point=map.get(id);
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)) throw new LayoutGap(id,"Unplaced table cell.");
  return point;
}

export function prepareTable(cells:Cell[],size:Size,places:Record<View,Positions>){
  const tracks=cells.map(cell=>{
    const {box,id,col,row}=cell;
    const inserted=get(places.insert,id),last=get(places.transpose,id);
    const first=col===2?inserted:get(places.original,id);
    const lifted=row===1?{x:inserted.x,y:size.shelf-box.rise*size.em}:inserted;
    const closed=row===1?lifted:get(places.closed,id);
    return {cell,home:last,first,inserted,lifted,closed,states:[first,inserted,lifted,closed,lifted,inserted,last]};
  });
  const band=tracks.filter(t=>t.cell.row===1);
  const top=Math.min(...band.map(t=>t.inserted.y));
  const bottom=Math.max(...band.map(t=>t.inserted.y+(t.cell.box.rise+t.cell.box.depth)*size.em));
  return {size,tracks,slot:{top:top-size.em*.2,height:bottom-top+size.em*.4}};
}

export type Prepared=ReturnType<typeof prepareTable>;
const ease=(t:number)=>t*t*(3-2*t);
const blend=(a:number,b:number,t:number)=>t===1?b:a+(b-a)*t;
export function tableFrame(table:Prepared,p:number) {
  if(!Number.isFinite(p)||p<0||p>1) throw new LayoutGap("grid","Use a progress value in the unit interval.");
  const beat=p*5;
  // Restore the space before returning the extracted row through it.
  const seq=[0,1,2,3,3.5,4,5],i=seq.findIndex((k,j)=>j>0&&k>=beat);
  const t=ease((beat-seq[i-1]!)/(seq[i]!-seq[i-1]!));
  const slot=i===2||i===4?t:i===3||i===5?1-t:0;
  const poses=table.tracks.map(({cell,states})=>{
    const a=states[i-1]!,b=states[i]!;
    return {x:blend(a.x,b.x,t),y:blend(a.y,b.y,t),
      scale:cell.col===2&&i===1?t:1,carried:cell.row===1&&beat>1&&beat<4};
  });
  return {poses,slot};
}
