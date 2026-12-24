import { LayoutGap } from "../layout-values.ts";
import { distributionMs,splitMs } from "../lesson-time.ts";
import { exp,frac,row,part } from "./catalog.ts";
import type { Proof } from "./proof-tracks.ts";

const inside=row("(",exp("x"),"+1)");
const argument=part("argument",inside);
const sin=part("sin",{fn:"sin"}),cos=part("cos",{fn:"cos"});
const rate=part("rate","2x"),dx=part("dx",row({space:"thin"},"dx"));
const sign=part("integral",{operator:"int"});
const derivative=frac("d","dx");

export const forward:Proof={
  id:"rules.chain.forward",attention:["argument","inside","rate"],
  steps:[
    {name:"Layers",notation:row(part("D",derivative),sin,argument),
      reading:"Differentiate sine of x squared plus one.",
      explain:"The outer operation is sine. Its input is the entire expression x² + 1."},
    {name:"Outside",notation:row(cos,argument,part("innerD",derivative),part("inside",inside)),
      reading:"Cosine at the same input, times the rate of that input.",
      explain:"The derivative of sine is cosine. Keep the input inside cosine and differentiate another copy."},
    {name:"Inside",notation:row(cos,argument,part("times","⋅"),rate),
      reading:"Cosine of x squared plus one, times 2x.",
      explain:"The 1 in the argument stays in place. In the derivative of that argument it contributes zero."}
  ],
  moves:[
    {ms:distributionMs,collect:{D:"cos",sin:"cos"},split:{cos:"sin",innerD:"argument"},copy:{inside:"argument"}},
    {ms:splitMs,collect:{innerD:"times",inside:"rate"},split:{times:"innerD",rate:"inside"}}
  ]
};

export const variants=[
  ["exact","2x",2,0],["scaled","x",1,0],["extra","2x + 1",2,1]
] as const;
export function match(factor:string){
  const chosen=variants.find(([k])=>k===factor);
  if(!chosen)throw new LayoutGap("factor","Choose one of the three linear factors.");
  const [id,label,slope,rest]=chosen;
  const scale=slope/2;
  return {id,label,scale,rest,
    inner:(x:number)=>x*x+1,
    integrand:(x:number)=>(slope*x+rest)*Math.cos(x*x+1),
    matched:(x:number)=>scale*Math.sin(x*x+1),
    recovered:(x:number)=>scale*2*x*Math.cos(x*x+1),
    remainder:(x:number)=>rest*Math.cos(x*x+1)};
}

export const names=["u","w","t"] as const;
export type Dummy=typeof names[number];
export function backward(factor:string,dummy:Dummy="u"):Proof{
  const differential="d"+dummy;
  const {id,rest,scale,label}=match(factor);
  const coefficient=scale===1?[]:[part("coefficient",frac("1","2"))];
  const tail=rest?[part("remaining","+J")]:[];
  const short=part("short","("+dummy+")");
  const c=part("constant","+C");
  const input=id==="exact"?rate:id==="scaled"?part("raw","x"):
    row(part("left","("),rate,part("remainder","+1"),part("right",")"));
  const initial=row(sign,input,cos,argument,dx);
  const ready=row(...coefficient,sign,rate,cos,argument,dx,...tail);
  const reason=id==="extra"?"The product 2x dx becomes "+differential+". The extra 1 leaves a cosine to integrate separately. Call its integral J.":
    id==="scaled"?"The factor x is half of 2x. Move the half outside the integral.":"The factor 2x is exactly the derivative of the argument.";
  return {id:"rules.chain."+id+(dummy==="u"?"":"."+dummy),attention:["rate","raw","du","remainder","remaining","coefficient"],
    steps:[
      {name:"Compare",notation:initial,reading:"Integrate cosine of x squared plus one with factor "+label+".",
        explain:"The argument suggests "+dummy+" = x² + 1. Look for "+differential+" = 2x dx. Compare that factor with "+label+"."},
      ...id==="exact"?[{name:"Name "+dummy,notation:row(sign,rate,cos,short,dx),
        reading:"Write "+dummy+" for the argument.",explain:"Let "+dummy+" = x² + 1. The factor 2x and the differential dx still form a pair."}]:
        [{name:rest?"Split":"Scale",notation:ready,reading:rest?"Set the extra cosine aside.":"Factor out one half.",explain:reason}],
      {name:"Replace",notation:row(...coefficient,sign,cos,short,part("du",row({space:"thin"},differential)),...tail),
        reading:"Use "+dummy+" and "+differential+" in the matched integral.",explain:reason+" The matched integral now uses only "+dummy+"."},
      {name:"Integrate",notation:row(...coefficient,sin,short,...tail,c),
        reading:"Integrate cosine with respect to "+dummy+".",explain:"The derivative of sine is cosine. Keep any outside factor and the constant of integration."},
      {name:"Return",notation:row(...coefficient,sin,argument,...tail,c),
        reading:"Restore x squared plus one inside sine.",explain:"Differentiate the result to check the factor. "+
          (rest?"The sine accounts for the 2x term. J still supplies the extra cosine.":"Every part of the integrand is accounted for.")}
    ],
    moves:[
      ...id==="exact"?[{ms:splitMs,collect:{argument:"short"},split:{short:"argument"}}]:id==="scaled"?[{ms:splitMs,collect:{raw:"rate"},split:{coefficient:"raw",rate:"raw"}}]:
        [{ms:splitMs,collect:{left:"rate",right:"rate",remainder:"remaining"},split:{remaining:"remainder"}}],
      id==="exact"?{ms:distributionMs,collect:{rate:"du",dx:"du"},split:{du:"dx"}}:
        {ms:distributionMs,collect:{rate:"du",argument:"short",dx:"du"},split:{short:"argument",du:"dx"}},
      {ms:splitMs,collect:{integral:"sin",cos:"sin",du:"constant"},split:{sin:"cos",constant:"du"}},
      {ms:splitMs,collect:{short:"argument"},split:{argument:"short"}}
    ]};
}
