import { LayoutGap } from "../layout-values.ts";
import { number } from "./dom.ts";

// The published competitive example requires upward-sloping supply.
// This one-period comparison instead fixes constant marginal cost.
export const games = ["competition","monopoly","cournot","bertrand","variety"] as const;
export type Game = typeof games[number];
export type Shock = "cost"|"demand";
export const profiles = {
  competition:{
    name:"Competition", who:"Price takers", rule:"P = m",
    change:"Start with identical goods and firms that take the market price as given.",
    explain:"Price equals marginal cost. Read quantity from demand at that price. All mutually beneficial trades occur."
  },
  monopoly:{
    name:"Monopoly", who:"One seller", rule:"A − 2Q = m",
    change:"One seller now chooses total output. It faces the original market demand.",
    explain:"One extra unit lowers the price of every unit sold. Set marginal revenue equal to marginal cost, then go up to demand to read the price."
  },
  cournot:{
    name:"Cournot", who:"Two set quantity", rule:"qᵢ = (A − m − qⱼ)/2",
    change:"Split the seller in two. Each chooses a quantity at the same time, taking the other’s output as given.",
    explain:"Each firm faces a residual demand. At the symmetric solution each supplies a third of A − m. The market price clears their combined output."
  },
  bertrand:{
    name:"Bertrand", who:"Two set price", rule:"p₁ = p₂ = m",
    change:"Keep the two sellers and the identical goods. Switch the choice from quantity to price.",
    explain:"The lower quote wins the market. A tie above cost invites undercutting. At cost neither firm gains by undercutting. Ties split demand equally."
  },
  variety:{
    name:"Differentiated", who:"Distinct sellers", rule:"Need firm demand",
    change:"Differentiate the products. Replace the common price and quantity with each firm’s own price and sales.",
    explain:"Specify how buyers substitute across products. For monopolistic competition, entry can drive economic profit to zero while price exceeds marginal cost if average cost stands above marginal cost at the chosen output."
  }
} as const;

export function conditions(shock:Shock,p:number,sampling:"tenths"|"continuous"="tenths") {
  if (!Number.isFinite(p) || p<0 || p>1 || (shock!=="cost" && shock!=="demand"))
    throw new LayoutGap("market","Choose one intervention and a progress value from zero to one.");
  // The two interventions are alternatives. Never carry the other change
  // through an experiment boundary.
  const step = sampling==="continuous"?p*3:Math.round(p*30)/10;
  return {A:14+(shock==="demand"?step:0),m:2+(shock==="cost"?step:0)};
}

export function market(game:Game,{A,m}:ReturnType<typeof conditions>) {
  if (game==="variety") return {kind:"conditional",game} as const;
  if (!Number.isFinite(A) || !Number.isFinite(m) || A<=m || m<0)
    throw new LayoutGap("market","These interior comparisons require A > m ≥ 0.");
  const efficient = A-m;
  const Q=game==="monopoly"?efficient/2:game==="cournot"?2*efficient/3:efficient;
  const P=A-Q;
  const firmQ=game==="competition"?undefined:game==="monopoly"?Q:Q/2;
  const profit=game==="competition"||game==="bertrand"?0:(P-m)*Q;
  const surplus=Q*Q/2,loss=(efficient-Q)**2/2;
  const entry=game==="cournot"?{Q:3*efficient/4,P:A-3*efficient/4}:
    game==="monopoly"?undefined:{Q,P};
  return {kind:"computed",game,A,m,P,Q,firmQ,profit,surplus,loss,entry} as const;
}
export type Outcome = ReturnType<typeof market>;
export const measures = [
  ["who","Choice"],["rule","Decision rule"],["Q","Quantity Q"],["P","Price P"],
  ["surplus","Consumer surplus"],["profit","Combined profit"],["loss","Lost surplus"],["entry","One more seller"]
] as const;
export type Measure = typeof measures[number][0];

const gaps = {Q:"Product demands",P:"Firm prices",surplus:"Valuations",profit:"Costs & sales",
  loss:"Benchmark",entry:"Entry model"};

export function reading(result:Outcome,metric:Measure) {
  if (metric==="rule"||metric==="who") return profiles[result.game][metric];
  if (result.kind==="conditional") return gaps[metric];
  if (metric==="entry") return result.entry ? "("+number(result.entry.Q)+", "+number(result.entry.P)+")" : "Choose a game";
  return number(result[metric]);
}

export function walkthrough(rows:readonly Measure[],scenario:ReturnType<typeof conditions>) {
  if (!rows.length || new Set(rows).size!==rows.length ||
      rows.some(id=>!measures.some(([v])=>v===id)))
    throw new LayoutGap("walkthrough","Choose one or more different rows from this table.");
  return games.map(game=>{
    const result=market(game,scenario);
    const values=rows.map(id=>{
      const [,label]=measures.find(([key])=>key===id)!;
      const value=reading(result,id);
      return {id,label,value:result.kind==="conditional" && id!=="rule" && id!=="who" ?
        "Requires "+value.toLowerCase():value};
    });
    return {game,...profiles[game],values};
  });
}
