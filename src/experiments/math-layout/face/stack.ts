import { LayoutGap } from "../layout-values.ts";
import { bar,composeBox,type Box,type Placement } from "./box.ts";
import { em,type Depth } from "./math-face.ts";

export function fraction(path:string,top:Box,bottom:Box,display:boolean,level:Depth):Box{
  const width=Math.max(top.width,bottom.width)+.16;
  const axis=em("AxisHeight"),thickness=em("FractionRuleThickness");
  const rule=bar(path+".bar","fraction bar",width,thickness,level);
  const above=em(display?"FractionNumDisplayStyleGapMin":"FractionNumeratorGapMin");
  const below=em(display?"FractionDenomDisplayStyleGapMin":"FractionDenominatorGapMin");
  const up=Math.max(em(display?"FractionNumeratorDisplayStyleShiftUp":"FractionNumeratorShiftUp"),
    axis+thickness/2+above+top.depth);
  const down=Math.max(em(display?"FractionDenominatorDisplayStyleShiftDown":"FractionDenominatorShiftDown"),
    -axis+thickness/2+below+bottom.rise);
  return composeBox(width,[[top,(width-top.width)/2,-up],[rule,0,-axis],[bottom,(width-bottom.width)/2,down]]);
}

export function scripts(base:Box,sup:Box|undefined,sub:Box|undefined,cramped:boolean,operator=false,slanted=false){
  if(!sup&&!sub)return base;
  const compound=operator||base.marks.length!==1;
  let up=Math.max(em(cramped?"SuperscriptShiftUpCramped":"SuperscriptShiftUp"),
    compound?base.rise-em("SuperscriptBaselineDropMax"):0,(sup?.depth??0)+em("SuperscriptBottomMin"));
  // An integral has a tail below the writing line. Use the tail as
  // attachment, leaving one rule of air and half the italic correction.
  const drop=slanted?em("FractionRuleThickness"):em("SubscriptBaselineDropMin");
  let down=Math.max(em("SubscriptShiftDown"),compound?base.depth+drop:0,
    (sub?.rise??0)-em("SubscriptTopMax"));
  if(sup&&sub){
    const need=em("SubSuperscriptGapMin")-(up+down-sup.depth-sub.rise);
    if(need>0){
      const lift=Math.min(need,Math.max(0,em("SuperscriptBottomMaxWithSubscript")+sup.depth-up));
      up+=lift;down+=need-lift;
    }
  }
  // Large sloping operators include their right overhang in the advance.
  const sx=operator?base.width:base.width+base.italic;
  const bx=operator?base.width-base.italic*(slanted?.5:1):base.width;
  const parts:Placement[]=[[base,0,0]];
  if(sup)parts.push([sup,sx,-up]);
  if(sub)parts.push([sub,bx,down]);
  const width=Math.max(...parts.map(([box,x])=>box.width+x));
  return composeBox(width+em("SpaceAfterScript"),parts);
}

export function limits(base:Box,upper:Box|undefined,lower:Box|undefined){
  const parts:Placement[]=[[base,0,0]];
  if(upper){
    const y=Math.max(em("UpperLimitBaselineRiseMin"),upper.depth+em("UpperLimitGapMin"));
    parts.push([upper,(base.width-upper.width+base.italic)/2,-base.rise-y]);
  }
  if(lower){
    const y=Math.max(em("LowerLimitBaselineDropMin"),lower.rise+em("LowerLimitGapMin"));
    parts.push([lower,(base.width-lower.width-base.italic)/2,base.depth+y]);
  }
  const left=Math.min(...parts.map(([,x])=>x)),right=Math.max(...parts.map(([b,x])=>x+b.width));
  return composeBox(right-left,parts.map(([b,x,y])=>[b,x-left,y]));
}

export function matrix(path:string,rows:Box[][]){
  const n=rows[0]?.length;
  if(!n||rows.some(r=>r.length!==n))throw new LayoutGap(path,"Supply a rectangular matrix with a nonempty first row.");
  const widths=Array.from({length:n},(_,j)=>Math.max(...rows.map(r=>r[j]!.width)));
  const width=widths.reduce((a,b)=>a+b,0)+(n-1);
  const slots:Placement[]=[];
  let bottom=0;
  for(const row of rows){
    const baseline=bottom+Math.max(.8,...row.map(cell=>cell.rise));
    let x=0;
    for(const [i,cell] of row.entries()){
      slots.push([cell,x+(widths[i]!-cell.width)/2,baseline]);
      x+=widths[i]!+1;
    }
    bottom=baseline+Math.max(.35,...row.map(cell=>cell.depth))+.2;
  }
  const center=(bottom-.2)/2+em("AxisHeight");
  const out=composeBox(width,slots.map(([b,x,y])=>[b,x,y-center]));
  return {...out,rise:center,depth:bottom-.2-center};
}
