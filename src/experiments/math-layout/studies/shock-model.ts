import {LayoutGap} from "../layout-values.ts";
import {number} from "../night/dom.ts";
import {conditions,games,market,profiles,walkthrough,type Game,type Measure,type Outcome,type Shock}
  from "../night/market-model.ts";

export type Change=Shock|"rewrite";
export type Equilibrium=Extract<Outcome,{kind:"computed"}>;
export const title=(game:Game)=>game==="competition"?"Perfect competition":
  game==="variety"?"Monopolistic competition":profiles[game].name;
export const changes:ReadonlyArray<[Change,string]>=[
  ["cost","Cost rises by 3"],["demand","Demand rises by 3"],["rewrite","Rewrite only"]
];
export const contrasts:ReadonlyArray<[Measure,string]>=[
  ["Q","Output"],["P","Price"],["profit","Profit"],["surplus","Buyer surplus"],["loss","Lost surplus"],["rule","Choice rule"]
];
export const assumptions="For the first four models, use one identical good, no capacity limits, no fixed costs and a constant marginal cost m. Demand is P = A − Q. Start with A = 14 and m = 2. Tied price setters split demand.";
export function outcome(game:Game,shock:Change,p:number){
  if(!games.includes(game))throw new LayoutGap("game","Choose a listed market.");
  if(shock==="rewrite"){
    if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("rewrite","Use a position on this reading.");
    return market(game,conditions("demand",0));
  }
  return market(game,conditions(shock,p,"continuous"));
}
export function explainChange(game:Game,shock:Change){
  const old=outcome(game,shock,0),next=outcome(game,shock,1);
  if(old.kind!=="computed"||next.kind!=="computed")return {kind:"undetermined",
    reason:"The common demand curve cannot price distinct products. Give each firm a demand curve, the way buyers substitute, costs including fixed costs, and the entry and exit rules. Specify the time horizon before comparing profits."} as const;
  const share=game==="cournot"?"two thirds":number((next.P-old.P)/3,3);
  const relation=shock==="cost"?"Cost shifts up. The selling point moves along the same demand curve.":
    shock==="demand"?"Demand shifts up. Cost stays fixed.":
    "P = 14 − Q and Q = 14 − P describe the same pairs. Rewriting changes neither the curve nor the outcome.";
  const comparison=shock==="rewrite"?"":shock==="cost"?
    "For each unit of extra cost, the price rises by "+share+".":
    game==="competition"||game==="bertrand"?"The full increase becomes additional sales at the same price.":
    "Price rises by "+number(next.P-old.P)+" and sales rise by "+number(next.Q-old.Q)+".";
  return {kind:shock==="rewrite"?"rewrite":"shock",old,next,relation,comparison} as const;
}
export function guide(shock:Change,rows:readonly Measure[]){
  if(rows.some(r=>!contrasts.some(([key])=>key===r)))
    throw new LayoutGap("measure","Choose a contrast offered for both endpoints.");
  const initial=walkthrough(rows,conditions("cost",0));
  const final=walkthrough(rows,shock==="rewrite"?conditions("cost",0):conditions(shock,1));
  return final.map((step,i)=>{
    const change=explainChange(step.game,shock);
    const values=step.values.map((v,k)=>({...v,before:initial[i]!.values[k]!.value}));
    const readings=values.map(v=>v.label+" "+(v.value===v.before?
      "stays at "+v.value:"goes from "+v.before+" to "+v.value)+".");
    const text=change.kind==="undetermined"?change.reason:
      [change.relation,change.comparison,...readings].filter(Boolean).join(" ");
    return {game:step.game,title:title(step.game),change,values,text,rule:profiles[step.game].rule};
  });
}
export const pair=(o:Equilibrium)=>"Q = "+number(o.Q)+", P = "+number(o.P);
export function curves(result:Equilibrium){
  const {A,m,game}=result;
  const paths=[
    {id:"demand",end:[0,A,A,0]},
    {id:"MC",end:[0,m,18,m]}
  ];
  if(game==="monopoly")paths.push({id:"MR",end:[0,A,A/2,0]});
  return paths;
}
