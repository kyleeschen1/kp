import {compileExpression,constant} from "../../../math/expression.ts";
import {matrixProduct} from "../../../math/matrix-product.ts";
import {createKpScalarExpression,createKpTypedMatrix,type KpScalarValue} from "../../../math/typed-semantic-math.ts";
import {LayoutGap} from "../layout.ts";

const scalar=(id:string,value:number)=>createKpScalarExpression({id,expression:constant(value)});
export const exampleRevision="paired-errors.1";
export const offDiagonal=["12","21"] as const;
export type Entry=typeof offDiagonal[number];
export const sections=["entry","parts","twice"] as const;
export type Section=typeof sections[number];
export const readings={
  algebra:{title:"Linear algebra",edition:"forms.1",order:sections,form:"xᵀAx",
    vector:"x",symbol:"A",condition:"Use a real 2 × 2 matrix and a column vector. Combining the two equal contributions below uses symmetry."},
  statistics:{title:"Statistics",edition:"variance.1",order:["twice","parts","entry"] as const,form:"wᵀΣw",
    vector:"w",symbol:"σ",condition:"Two real errors have finite variances and refer to the same measurement in millimetres. The weights are fixed. Independence is unnecessary."}
} as const;
export type Book=keyof typeof readings;

export function example(change:"symmetric"|"skew-added"){
  const id=change==="symmetric"?exampleRevision:"asymmetric.1";
  const cell=(i:number,value:number)=>scalar(id+".M."+i,value);
  const matrix=createKpTypedMatrix({id:id+".M",rows:[
    [cell(11,4),cell(12,change==="symmetric"?1:3)],
    [cell(21,change==="symmetric"?1:-1),cell(22,9)]
  ] as const});
  const x=scalar(id+".x.1",2),y=scalar(id+".x.2",3);
  const column=createKpTypedMatrix({id:id+".column",rows:[[x],[y]] as const});
  const row=createKpTypedMatrix({id:id+".row",rows:[[x,y]] as const});
  const action=matrixProduct({id:id+".action",left:matrix,right:column});
  const total=matrixProduct({id:id+".form",left:row,right:action.result});
  const number=(s:KpScalarValue)=>compileExpression(s.expression)({});
  const pieces=action.cells.flatMap(({rowIndex:i,dot})=>dot.pairs.map(({left,right,product,index:j})=>{
    const scale=total.cell(0,0).dot.pairs[i]!.left;
    return {source:left.id,key:String(i+1)+String(j+1),entry:number(left),
      factors:[number(scale),number(left),number(right)],value:number(scale)*number(product)};
  }));
  return {id,matrix,pieces,total:number(total.cell(0,0).result),
    symmetric:pieces[1]!.entry===pieces[2]!.entry};
}
export const errors=example("symmetric");
export const contrast=example("skew-added");

export function visit(book:Book,section:Section,entry:Entry){
  return {book,section,entry,edition:readings[book].edition,revision:errors.id,
    source:errors.pieces.find(p=>p.key===entry)!.source};
}
export type Visit=ReturnType<typeof visit>;
function validate(v:Visit){
  if(!Object.hasOwn(readings,v.book)||!sections.includes(v.section)||!offDiagonal.includes(v.entry))
    throw new LayoutGap("visit","Choose a passage and one of the two cross terms.");
  const original=visit(v.book,v.section,v.entry);
  if(v.edition!==original.edition||v.revision!==original.revision||v.source!==original.source)
    throw new LayoutGap("edition","This passage refers to a different edition, example or matrix entry.");
}

export function compare(from:Visit){
  validate(from);
  const book=from.book==="algebra"?"statistics":"algebra";
  const section=from.section==="twice"?"entry":"twice";
  return {from:{...from},to:visit(book,section,from.entry)};
}
export function returnTo(link:ReturnType<typeof compare>){
  const expected=compare(link.from).to;
  validate(link.to);
  if(expected.book!==link.to.book||expected.section!==link.to.section||expected.entry!==link.to.entry)
    throw new LayoutGap("return","The comparison no longer refers to the same contribution.");
  return {...link.from};
}

export function opening(params:URLSearchParams):Visit{
  const book=params.get("book")??"algebra";
  if(book!=="algebra"&&book!=="statistics")throw new LayoutGap("book","Choose algebra or statistics.");
  const entry=params.get("cell")??"12",section=params.get("passage")??readings[book].order[0];
  if((entry!=="12"&&entry!=="21")||!sections.some(s=>s===section))
    throw new LayoutGap("visit","Choose cell 12 or 21 and the entry, parts or twice passage.");
  const item=visit(book,sections.find(s=>s===section)!,entry);
  if(params.has("edition")&&params.get("edition")!==item.edition)
    throw new LayoutGap("edition","The selected book has a different edition.");
  validate({...item,revision:params.get("rev")??item.revision});
  return item;
}
