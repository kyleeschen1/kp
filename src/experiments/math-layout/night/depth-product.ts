import {impact,product} from "./matrix-example.ts";
import {MatrixProductGap} from "../../../math/matrix-product.ts";

export const {value}=impact(0,0);
export const terms=product.cells.flatMap(cell=>cell.dot.pairs.map(pair=>({
  pair,cell,i:cell.rowIndex,j:cell.columnIndex,k:pair.index,id:pair.product.id,amount:value(pair.product)
})));
export function select(i:number,k:number,j:number){
  const cell=product.cell(i,j);
  const selected=terms.find(t=>t.cell===cell&&t.k===k);
  if(!selected)throw new MatrixProductGap("Choose one of the three common indices.");
  const dot=terms.filter(t=>t.cell===cell),layer=terms.filter(t=>t.k===k);
  return {selected,dot,layer,result:value(cell.result),
    column:product.leftParts.column(k),row:product.rightParts.row(k)};
}
export type Term=typeof terms[number];
export const depth={width:342,height:390,ox:191,oy:195,tilt:31,distance:1200,step:138,diameter:38};
export function anchor({i,j,k}:Term){
  return {x:(j-1)*87,y:(k-1)*depth.step,z:(2*i-1)*54};
}
export function camera(p:number){
  if(!Number.isFinite(p)||p<0||p>1)throw new MatrixProductGap("Choose an angle within the available turn.");
  const yaw=44*p-22;
  const a=yaw*Math.PI/180,b=depth.tilt*Math.PI/180;
  // Independent projection for hit and clearance checks. CSS owns paint.
  function project(item:Term){
    const q=anchor(item);
    const x=q.x*Math.cos(a)+q.z*Math.sin(a);
    const back=q.z*Math.cos(a)-q.x*Math.sin(a);
    const y=q.y*Math.cos(b)+back*Math.sin(b);
    const z=back*Math.cos(b)-q.y*Math.sin(b);
    const scale=depth.distance/(depth.distance-z);
    return {x:depth.ox+x*scale,y:depth.oy+y*scale,scale};
  }
  return {yaw,project};
}
