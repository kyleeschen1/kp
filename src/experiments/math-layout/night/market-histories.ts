import {LayoutGap} from "../layout-values.ts";

export const accounts={
  demand:{label:"Demand expanded",rule:"Competitive clearing",
    story:"Buyers want more at every price. Supply holds still. Sales rise along the same supply curve."},
  cost:{label:"Supply contracted",rule:"Competitive clearing",
    story:"The cost of producing an extra unit rose at every output. Demand holds still. Buyers move up the same demand curve."},
  tax:{label:"A tax opened a wedge",rule:"Two prices",
    story:"Demand and cost stay fixed. Sellers remit a new tax on each sale. Buyers pay more while sellers keep less. Check the tax record as well as receipts."},
  ceiling:{label:"A price ceiling ended",rule:"Rationing before the change",
    story:"The old ceiling was binding. Every available unit sold, with some orders unfilled. Lifting it lets the same two schedules clear."},
  conduct:{label:"One seller took control",rule:"A new decision rule",
    story:"One seller now chooses total output. Demand and aggregate cost hold still. Marginal revenue replaces price in the seller’s decision."}
} as const;
export type Account=keyof typeof accounts;
export const files=["tax","demand","conduct","ceiling","cost"] as const satisfies readonly Account[];
export const clues={
  sold:"Units sold",
  net:"Seller receipts per unit after tax",
  shortage:"Unfilled orders",
  cost:"Marginal cost at the original output",
  conduct:"Who sets output"
} as const;
export type Clue=keyof typeof clues;
type Conditions={demand:number;cost:number}&(
  {kind:"clearing"}|{kind:"tax";tax:number}|{kind:"ceiling";cap:number}|{kind:"monopoly"}
);

function solve(input:Conditions,base:number) {
  const {demand,cost,kind}=input;
  const tax=kind==="tax"?input.tax:0;
  // Inverse demand is A − Q and marginal cost is c + Q. A binding
  // ceiling rations by the short side. A single seller sets MR = MC.
  const sold=kind==="ceiling"?input.cap-cost:(demand-cost-tax)/(kind==="monopoly"?3:2);
  const price=kind==="ceiling"?input.cap:demand-sold;
  const shortage=demand-price-sold;
  if(sold<=0||shortage<0||(kind==="ceiling"&&shortage===0))
    throw new LayoutGap("history","Need positive trade and a binding cap in the rationed case.");
  const rule=kind==="monopoly"?"Single seller":"Price takers";
  return {price,sold,net:price-tax,shortage,cost:base+cost,conduct:rule,input};
}

export function history(account:Account,base:6|9=6){
  const normal={demand:2*base,cost:0,kind:"clearing"} as const;
  const increase=2*base/3;
  const high={...normal,demand:normal.demand+increase};
  const before=solve(account==="ceiling"?{...high,kind:"ceiling",cap:base}:normal,base);
  const after:Record<Account,Conditions>={
    demand:high,cost:{...normal,cost:increase},tax:{...normal,kind:"tax",tax:increase},
    ceiling:high,conduct:{...normal,kind:"monopoly"}
  };
  return {account,before,after:solve(after[account],base)};
}

export type History=ReturnType<typeof history>;
export function pair(h:History,field:Clue|"price"){
  return h.before[field]+" → "+h.after[field];
}

const names=["demand","cost","tax","ceiling","conduct"] as const satisfies readonly Account[];
export function compare(file:number,observed:ReadonlySet<Clue>,base:6|9=6){
  const id=files[file];
  if(!id)throw new LayoutGap("history","Choose a record from A to E.");
  const actual=history(id,base);
  const facts=["price" as const,...observed];
  const rows=names.map(account=>{
    const prediction=history(account,base);
    const conflict=facts.find(key=>actual.before[key]!==prediction.before[key]||actual.after[key]!==prediction.after[key]);
    return {prediction,conflict};
  });
  return {actual,rows,compatible:rows.filter(r=>!r.conflict).map(r=>r.prediction.account)};
}
