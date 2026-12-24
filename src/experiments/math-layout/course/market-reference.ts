import { LayoutGap } from "../layout-values.ts";
import { games,profiles,conditions,market,type Shock,type Game } from "../night/market-model.ts";
import { number } from "../night/dom.ts";
import type { Reference,ReferenceRow } from "./reference.ts";

const traps:Record<Game,ReferenceRow["trap"]>={
  competition:["Price taking determines each firm’s output at constant marginal cost.",
    "At price equal to marginal cost each unit earns zero margin. Demand fixes total output here. It does not fix individual shares."],
  monopoly:["The monopoly price is marginal revenue.",
    "At A = 14 and m = 2, marginal revenue reaches 2 at Q = 6. Buyers still pay 8 for each unit."],
  cournot:["Two sellers always compete price down to marginal cost.",
    "Here each chooses output. With A = 14 and m = 2, each supplies 4 and the price is 6."],
  bertrand:["Two sellers always earn the Cournot markup.",
    "Here one can undercut a shared price above cost and serve the entire market. The two identical products sell at cost."],
  variety:["Zero economic profit implies zero markup even with product differentiation.",
    "If average cost exceeds marginal cost, pricing at average cost covers fixed costs with a positive markup. Demand and entry must be specified."]
};

export const markets:Reference={
  id:"markets",columns:["Choice","Decision rule","At A = 14 and m = 2"],
  rows:games.map(id=>{
    const r=market(id,conditions("demand",0)),p=profiles[id];
    const result=r.kind==="conditional"?"Need demand for each product":`Q = ${number(r.Q)}, P = ${number(r.P)}`;
    return {id,name:p.name,cells:[p.who,p.rule,result],claim:p.explain,trap:traps[id],
      recall:{column:1,prompt:id==="variety"?"Which demand information is missing?":"What condition determines the outcome for these sellers?"},
      link:["Walk through all five markets","night.html?view=market&at=0"]};
  })
};

export function scenario(id:string,shock:Shock,p:number){
  const game=games.find(g=>g===id);
  if(!game)throw new LayoutGap(id,"Choose a listed market.");
  const initial=market(game,conditions(shock,0)),current=market(game,conditions(shock,p));
  if(current.kind==="conditional"||initial.kind==="conditional"){
    return {current,text:"Different products need separate demand curves. A shared market price and quantity are undetermined."};
  }
  const delta=(v:number)=>v>0?"+"+number(v):number(v);
  const text=`Q = ${number(current.Q)}, P = ${number(current.P)}. Changes from the start · quantity ${delta(current.Q-initial.Q)}, price ${delta(current.P-initial.P)}.`;
  return {current,text};
}
