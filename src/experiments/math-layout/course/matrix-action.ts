import { matrixProduct } from "../../../math/matrix-product.ts";
import { constant,compileExpression } from "../../../math/expression.ts";
import { createKpScalarExpression,createKpTypedMatrix,evaluateKpTypedMatrix,type KpScalarValue,type KpTypedMatrix } from "../../../math/typed-semantic-math.ts";
import { A,B,apply,maps,singular,type Pair,type Square } from "../night/inverse-example.ts";
import type { Notation } from "../cases.ts";
import { LayoutGap } from "../layout-values.ts";
import { distributionMs,splitMs } from "../lesson-time.ts";
import { part,row } from "./catalog.ts";

export const inputs=[
  ["example","(2, 3)",[2,3]],["one","First unit vector",[1,0]],["two","Second unit vector",[0,1]],
  ["kernel","(1, −1)",[1,-1]],["zero","Origin",[0,0]]
] as const;
export const measures=[splitMs,splitMs,distributionMs,distributionMs];
export const selections=["auto","row0","row1","column0","column1"] as const;
export type Focus=Exclude<typeof selections[number],"auto">;
export const pair=([x,y]:Pair,digits=2)=>"("+[x,y].map(v=>String(Number(v.toFixed(digits))).replace("-","−")).join(", ")+")";
export const vertex=(a:Pair,b:Pair,t:number):Pair=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const scalar=(s:KpScalarValue)=>compileExpression(s.expression)({});
const amount=(s:KpScalarValue)=>String(scalar(s));
const signed=(s:KpScalarValue):Notation=>scalar(s)<0?"("+amount(s)+")":amount(s);
const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);

function column(input:Pair,source:string){
  const entry=(index:0|1)=>createKpScalarExpression({id:source+"."+index,expression:constant(input[index])});
  return createKpTypedMatrix({id:source,rows:[[entry(0)],[entry(1)]]});
}

function multiply(id:keyof typeof maps,right:KpTypedMatrix<2,1>){
  const left=maps[id];
  const input:Pair=[scalar(right.rows[0]![0]!),scalar(right.rows[1]![0]!)];
  const product=matrixProduct({id:id+"."+right.id,left,right});
  const cells=evaluateKpTypedMatrix(product.result,{});
  const output:Pair=[cells[0]![0]!,cells[1]![0]!];
  const matrix=left.rows.map((r,i)=>r.map((v,j)=>part("row"+i,part("column"+j,part(v.id,amount(v))))));
  const vector=right.rows.map(r=>r.map(v=>part(v.id,amount(v))));
  const target=product.cells.map((c,i)=>[part("row"+i,part(c.result.id,amount(c.result)))]);
  const expression=row({matrix},{matrix:vector},"=",{matrix:target});
  const describe=(focus:Focus)=>{
    const index=focus==="column1"||focus==="row1"?1:0;
    if(focus==="row0"||focus==="row1"){
      const {dot,result}=product.cell(index,0);
      const terms=dot.pairs.map(p=>row(signed(p.left),"⋅",signed(p.right)));
      return {math:row(terms[0]!,"+",terms[1]!,"=",amount(result)),
        text:`Row ${index+1} gives the ${index?"vertical":"horizontal"} component of the output.`};
    }
    const column=product.leftParts.column(index).entries;
    return {math:row({base:"e",sub:String(index+1)},"↦",{matrix:column.map(v=>[amount(v)])}),
      text:"Column "+(index+1)+" gives the image of the "+(index?"vertical":"horizontal")+" unit vector. Its weight in this input is "+input[index]+"."};
  };
  function inspect(id:string){
    const cell=product.cells.find(c=>c.result.id===id||c.row.entries.some(x=>x.id===id));
    if(cell)return cell.rowIndex===0?"row0":"row1";
    if(id===right.rows[0]![0]!.id)return "column0";
    if(id===right.rows[1]![0]!.id)return "column1";
    throw new LayoutGap(id,"Choose an entry of this multiplication.");
  }
  return {id,input,product,output,expression,describe,inspect};
}

export function action(mode:string,vector:string){
  const input=inputs.find(([key])=>key===vector)?.[2];
  if(!input||!(mode==="shear"||mode==="collapse"))throw new LayoutGap("map","Choose an available map and input.");
  const forward=multiply(mode,column(input,"input."+vector));
  const map:Square=mode==="shear"?A:singular;
  const inverse=mode==="shear"?multiply("inverse",forward.product.result):undefined;
  const alternate:Pair=[input[0]+1,input[1]-1];
  if(!forward.output.every((value,i)=>value===apply(map,input)[i]&&
      (inverse?inverse.output[i]===input[i]:apply(map,alternate)[i]===value)))
    throw new LayoutGap("product","The numeric and semantic products disagree.");
  const unit1:Pair=[1,0],unit2:Pair=[0,1];
  const sample=(p:number,selection:string)=>{
    const requested=selections.find(x=>x===selection);
    if(!requested||!(p>=0&&p<=1))throw new LayoutGap("map","Choose a named role and a valid time.");
    const beat=4*p,move=smooth(beat-2),last=smooth(beat-3);
    const returning=!!inverse&&beat>3;
    function transform(v:Pair):Pair{
      const target=apply(map,v);
      return returning?vertex(target,apply(B,target),last):vertex(v,target,move);
    }
    const focus:Focus=requested!=="auto"?requested:returning?"row0":beat<1.5?"row0":beat<2.5?"row1":"column1";
    const e1=transform(unit1),e2=transform(unit2);
    const vector=transform(input);
    const giving=returning?inverse:forward;
    // The final singular step varies the preimage while keeping the true
    // image fixed. Replaying the drawing backward is never labeled inversion.
    const other=mode==="collapse"?vertex(input,alternate,last):undefined;
    const unit=focus==="column0"?unit1:unit2;
    const selectedBasis=returning?vertex(unit,apply(B,unit),last):transform(unit);
    const destination=returning?apply(B,unit):apply(map,unit);
    return {focus,vector,e1,e2,selectedBasis,destination,move,last,step:Math.round(beat),returning,giving,other,
      area:e1[0]*e2[1]-e1[1]*e2[0]};
  }
  return {forward,inverse,input,alternate,sample};
}
export type MatrixScene=ReturnType<typeof action>;
