import {catalog,type Entry} from "../course/catalog.ts";
import {mechanics} from "../course/mechanics-catalog.ts";
import {methodsCatalog} from "../course/methods-catalog.ts";
import {LayoutGap} from "../layout-values.ts";
import {moreObjects} from "./more-objects.ts";

export const entries:readonly Entry[]=[...moreObjects,...methodsCatalog,...mechanics];
const checks:Record<string,readonly [prompt:string,reason:string]>={
  "fourier.four":["If two records have identical magnitudes, must their samples match?",
    "No. In bin 1 the first record gives 2 and its shift gives −2i. Both have length 2."],
  "complex.turn":["What happens to i after one clockwise quarter turn?","It becomes 1 because −i times i equals 1."],
  "function.composition":["What does the square cover at x = 2?","The whole inner output, 3. The outer rule gives 9 + 3 = 12."],
  "algebra.binomial":["Why does the cross term contain 2?","Each factor supplies x once and h once. The two cross products are xh and hx."],
  "complete.square":["For x² + 6x + 5, what remains outside the square?","5 − 3² = −4. Expanding (x + 3)² − 4 returns the original polynomial."],
  "calculus.substitution":["With g(x) = x² + 1, what part of 2x + 1 matches g′(x)?","Only 2x. The constant 1 needs its own treatment."],
  "spring.damped":["When x = 0 and v > 0, which force is still acting?","The drag force −cv acts against motion. The spring force is zero."],
  "mechanics.component":["Does reversing the reference direction reverse physical velocity?","No. Both v and u reverse, keeping their product V."],
  "calculus.derivative":["What is the slope of x² at 3?","6. The secant slope through 3 and 3 + h is 6 + h."],
  "calculus.chain":["Which factor would a derivative of cos(x²) miss if we kept only −sin(x²)?","The derivative of x² gives the second factor 2x."],
  "calculus.integral":["What is the signed integral of x from −1 to 1?","Zero. The two triangular regions have opposite signs."],
  "matrix.product":["Can a 2 × 3 matrix act after a 3 × 4 matrix?","Yes. The shared size is 3. The result has 2 rows and 4 columns."],
  "matrix.inverse":["Can two identical columns occur in an invertible matrix?","No. The difference of those two basis vectors goes to zero."],
  "derivative.hessian":["Can the second derivative test distinguish x² + y⁴ and x² − y⁴ at zero?",
    "No. Both give diagonal entries 2 and 0 and zero mixed entries. The fourth powers give opposite signs on the y axis."],
  "probability.standard":["What score is one standard deviation below the mean?","−1. The numerator equals the negative of the denominator."],
  "market.demand":["If A is 10 and Q is 3, what price is on demand?","7. A transaction at that price still needs a seller."],
  "spring.energy":["In an ideal free oscillation, where is all the energy stored at a turning point?","In the spring. The instantaneous velocity vanishes."],
  "spring.elastic":["How does tripling displacement change stored energy?","It multiplies the energy by 9 at the same stiffness."],
  "spring.kinetic":["At a fixed mass, what does reversing velocity do to kinetic energy?","It leaves v² and therefore kinetic energy unchanged."],
  "spring.x":["If the mass returns to the starting point, has it necessarily traveled zero distance?","No. The change in position vanishes even on a nonempty round trip."],
  "spring.v":["Can the velocity be negative when displacement is positive?","Yes. Start to the right and move toward the center."],
  "spring.k":["Can a measurement at equilibrium determine stiffness from F and x?","No. Both measurements vanish for every stiffness."],
  "spring.m":["Does a resting body have zero mass?","Zero momentum at rest gives no information about the mass."],
  "spring.force":["At x < 0, which way does the spring pull?","Toward the positive direction, since the force is −kx."],
  "spring.equation":["Does fixing stiffness and mass determine one motion?","No. Release position and velocity are still needed."]
};

type Change={id:string;from:string;description:string;example:string}&(
  |{kind:"synonym";alias:string;spelling:string}
  |{kind:"macro";command:string;spelling:string}
  |{kind:"rewrite";to:string;requires:string}
  |{kind:"model";to:string;added:string});
export const changes:readonly Change[]=[
  {id:"alias",from:"spring.x",kind:"synonym",alias:"s",spelling:"s",
    description:"The letter s names the very same displacement as x. Keep the units, the reference point and the object ID.",
    example:"?view=macros&case=alias&part=2"},
  {id:"expand",from:"spring.elastic",kind:"macro",command:"elastic",spelling:String.raw`\elastic{k}{s}`,
    description:"The command binds stiffness and displacement to a checked energy term. It supplies the square and division by two.",
    example:"?view=macros&case=alias"},
  {id:"divide",from:"spring.elastic",kind:"rewrite",to:"spring.k",requires:"A linear spring with nonzero displacement.",
    description:"From U = kx²/2, recover k = 2U/x². At equilibrium every stiffness gives the same zero energy.",
    example:"?view=macros&source=k%3D%5Cfrac%7B2U%7D%7Bx%5E2%7D"},
  {id:"drag",from:"spring.equation",kind:"model",to:"spring.damped",added:"A velocity-dependent force with c > 0.",
    description:"Include drag. The same position and speed can now give a different acceleration. Total mechanical energy can decrease.",
    example:"?view=loss&zeta=0.4"},
  {id:"rotate",from:"fourier.four",kind:"rewrite",to:"fourier.four",requires:"Four samples and the chosen negative exponent.",
    description:"One step of the exponential is exactly −i. Raise it to the integer power kn. For eight samples this quarter turn would give the wrong first bin.",
    example:"night.html?view=spectrum"},
  {id:"mixed",from:"derivative.hessian",kind:"rewrite",to:"derivative.hessian",requires:"Equal mixed partials, guaranteed here by continuity.",
    description:"The two off-diagonal contributions combine as 2ab times one mixed partial.",
    example:"?view=linear&table=hessian"},
  {id:"shift",from:"complete.square",kind:"rewrite",to:"complete.square",requires:"A monic quadratic over the reals in this form.",
    description:"Adding and subtracting the same square leaves the value unchanged for every input.",example:"?view=square&at=300"}
];
export const changeNames={synonym:"Synonym",macro:"Semantic macro",rewrite:"Conditional rewrite",model:"Change of model"};
export function inventory(records:readonly Entry[]=entries,relations:readonly Change[]=changes){
  const graph=catalog(records);
  for(const change of relations){
    graph.get(change.from);
    if("to" in change)graph.get(change.to);
    if(change.kind==="model"&&(change.to===change.from||!change.added.trim()))
      throw new LayoutGap(change.id,"Name the new model and the assumption it introduces.");
    if(change.kind==="rewrite"&&!change.requires.trim())throw new LayoutGap(change.id,"Give the condition for rewriting.");
  }
  const connected=(id:string)=>relations.filter(c=>c.from===id||"to" in c&&c.to===id);
  function packet(id:string,revision?:string){
    const data=graph.packet(id),{entry}=data;
    if(revision!==undefined&&entry.revision!==revision)
      throw new LayoutGap(id,"This object revision is not in the local inventory.");
    const check=checks[id];
    if(!check)throw new LayoutGap(id,"Write a check for this object.");
    const [prompt,reason]=check;
    return {...data,changes:connected(id),check:{prompt,reason}};
  }
  const index=records.map(record=>{
    const {entry,check,changes}=packet(record.id);
    const words=[entry.id,entry.title,entry.area,entry.definition,entry.assumption,entry.limit,
      ...entry.roles.flatMap(r=>[r.id,r.name,r.meaning]),...entry.forms.map(([name])=>name),
      ...changes.flatMap(c=>[changeNames[c.kind],c.description]),check.prompt,
      ...graph.forward(entry.id).flatMap(e=>[e.to,graph.get(e.to).title,e.reason])];
    return {record,content:words.join(" ").toLocaleLowerCase("en")};
  });
  function find(query:string,kind?:Change["kind"]){
    const tokens=query.trim().toLocaleLowerCase("en").split(/\s+/);
    return index.filter(({record,content})=>tokens.every(word=>content.includes(word))&&
      (!kind||connected(record.id).some(c=>c.kind===kind))).map(x=>x.record);
  }
  function select(id:string,role?:string,revision?:string){
    const p=packet(id,revision);
    const selected=role===undefined?p.entry.roles[0]:p.entry.roles.find(r=>r.id===role);
    if(!selected)throw new LayoutGap("role","Choose a role belonging to "+id+".");
    return {...p,selected};
  }
  return {...graph,packet,select,find};
}
export const library=inventory();
export function objectUrl(id:string,role?:string){
  const {entry,selected}=library.select(id,role);
  return "?"+new URLSearchParams({view:"objects",id,role:selected.id,rev:entry.revision});
}
