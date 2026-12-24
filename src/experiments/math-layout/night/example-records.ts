import {quartic,coefficients} from "./fourth-order.ts";
import {A,B,both,identity,sensitive,singular,transfer,undo} from "./inverse-example.ts";
import {LayoutGap} from "../layout-values.ts";

const family=coefficients.map(quartic);
const units=family.map(q=>({source:q.source.id,derivative:q.hessian.id,coefficient:q.a,
  gradient:q.gradient,hessian:q.matrix,sectionAtOne:q.section("y",1).z,origin:q.verdict}));
const provenance="docs/project/reviews/2026-12-23-reference-tables.md#what-a-library-entry-needs";
export const records={
  inverse:{
    id:"matrix.inverse",revision:"shear.1",title:"Two-sided inverse",
    source:"src/experiments/math-layout/night/inverse-example.ts",
    condition:"A maps ℝ² to ℝ². Use real column vectors. For a two-sided inverse in finite dimensions the two spaces must have the same dimension.",
    roles:[
      {id:"inverse.A",name:"A",meaning:"The forward map shears horizontally."},
      {id:"inverse.B",name:"B",meaning:"The return map undoes that shear."},
      {id:"inverse.I",name:"I",meaning:"The identity leaves every input fixed."}
    ],
    syntax:"A⁻¹ names a map that undoes A. Taking reciprocals entry by entry would even ask us to divide by zero here.",
    definition:"B is the inverse of A when AB = BA = I.",
    example:"A = [[1, 1], [0, 1]] sends (x, y) to (x + y, y). To recover x, subtract the second output from the first. That gives B = [[1, −1], [0, 1]].",
    evidence:{A,B,identity,compositions:both,singular,sensitive},
    failure:"The matrix [[1, 1], [2, 2]] sends both (1, −1) and (0, 0) to (0, 0). No single output can tell us which input to restore.",
    caution:"With rows [1, 1] and [1, 1 + 1/1024], changing the output by (0, 1/1024) changes the input by (−1, 1). Even an existing inverse can amplify errors. To recover one input, solve the system directly.",
    related:"A rectangular matrix may have a left or a right inverse. For a real matrix, composing with its Moore–Penrose pseudoinverse in the order AA⁺ projects onto the column space.",
    demos:[
      {kind:"available",label:"Both products on this page",href:"#evidence"},
      {kind:"related",label:"Separate 2 × 3 by 3 × 3 example",href:"?view=matrix-impact"},
      {kind:"available",label:"Shear and return (2, 3)",href:"course.html?view=matrix-path&map=shear&input=example"}
    ],
    check:{id:"inverse.transfer",text:"C = [[1, −2], [0, 1]]. What operation undoes C? Verify both compositions.",input:transfer}
  },
  hessian:{
    id:"derivative.hessian",revision:"fourth-order.1",title:"Hessian at a point",
    source:"src/experiments/math-layout/night/fourth-order.ts",
    condition:"A real scalar function of (x, y) has continuous second partial derivatives near the origin. For the extremum test, first check that the gradient is zero.",
    roles:[
      {id:family[0]!.source.id,name:"f",meaning:"Choose the source f(x, y) = x² + y⁴ first."},
      {id:"quartic.x",name:"x",meaning:"First coordinate in the row and column order."},
      {id:"quartic.y",name:"y",meaning:"Second coordinate, the direction where the quadratic term vanishes."},
      {id:family[0]!.hessian.id,name:"H",meaning:"The matrix of second derivatives of this f."}
    ],
    syntax:"H_f(0, 0) records the function and the evaluation point. The row and column indices identify the two variables of differentiation.",
    definition:"For the order (x, y), the entries are fₓₓ, fₓᵧ in the first row and fᵧₓ, fᵧᵧ in the second. Continuity of the second partials gives symmetry.",
    example:"For f(x, y) = x² + y⁴ the Hessian is [[2, 0], [0, 12y²]]. At the origin its diagonal is (2, 0). The sum is strictly positive away from the origin.",
    evidence:units,
    failure:"Reverse the sign of y⁴. At the origin both the gradient and the Hessian stay the same. Along y the height is now negative away from zero, so the minimum becomes a saddle.",
    caution:"At a stationary point, positive definiteness gives a strict local minimum. A zero eigenvalue here leaves a direction that needs another test.",
    related:"The Hessian is the Jacobian of the gradient. The second-order Taylor term uses one half of its quadratic form.",
    demos:[
      {kind:"available",label:"The same surface, Hessian and two cuts",href:"?view=curvature&at=1000"},
      {kind:"related",label:"A different use of a quadratic form",href:"?view=books"},
      {kind:"gap",label:"The prepared surfaces cover just x² + ay⁴ for a equal to 1, 0 or −1."}
    ],
    check:{id:"hessian.transfer",text:"At the origin, what is the Hessian of g(x, y) = 4x² − 3y⁶? Can you classify the point?",input:"4x² − 3y⁶"}
  }
} as const;
export type Topic=keyof typeof records;

export const routes={
  inverse:[
    {name:"Undo",needs:["Coordinate pairs","Addition and subtraction"],step:"Start at (2, 3). A moves it to (5, 3). B returns it to (2, 3). Use the same subtraction for an arbitrary pair."},
    {name:"Verify",needs:["Matrix multiplication","Identity matrix"],step:"Compute AB and BA. In both products the upper-right terms cancel. The diagonal entries are 1 and the lower-left entry is 0."},
    {name:"Existence",needs:["Linear independence","Basis of ℝ²"],step:"Independent columns in ℝ² form a basis. Each output has unique coordinates in that basis, which gives a unique inverse map. A nonzero kernel vector would break uniqueness."}
  ],
  hessian:[
    {name:"Construct",needs:["Partial derivatives"],step:"Differentiate first to get (2x, 4y³). Differentiate both components in order x, y, then evaluate the resulting matrix."},
    {name:"Interpret",needs:["Gradient","Quadratic forms"],step:"For a small displacement (u, v), the second-order term at the origin is u². Set u to zero to inspect what it omits."},
    {name:"Classify",needs:["Signs of even powers","Local extrema"],step:"Compare the two axes. Positive and negative values arbitrarily close to the origin establish a saddle. To establish a strict minimum, check every direction with the full expression."}
  ]
} as const;

// The two local records are authoring specimens. No reader capability
// is inferred from a related demonstration or a speculative link.
export function commission(topic:Topic,revision:string,index:number,includeCriterion=false){
  const record=records[topic],route=routes[topic][index];
  if(record.revision!==revision||!route)throw new LayoutGap("record","Return to the original purpose and source revision.");
  if(topic==="hessian"&&includeCriterion)throw new LayoutGap("criterion","This extension is specific to the inverse example.");
  const optional=includeCriterion?["For a square matrix, a nonzero determinant is equivalent to invertibility. Here det(A) = 1."]:[];
  return {id:record.id,revision,source:record.source,brief:provenance,status:"local candidate",
    host:"/experiments/math-layout/night.html?view=object-records",
    condition:record.condition,roles:record.roles,purpose:route.name,
    prerequisites:[...route.needs,...(includeCriterion?["Determinant of a square matrix"]:[])],
    definition:record.definition,syntax:record.syntax,example:record.example,step:route.step,optional,
    failure:record.failure,caution:record.caution,related:record.related,
    available:record.demos.filter(d=>d.kind==="available"),
    relatedExamples:record.demos.filter(d=>d.kind==="related"),
    gaps:record.demos.filter(d=>d.kind==="gap"),evidence:record.evidence,check:record.check};
}

export function key(topic:Topic,revision:string,id:string){
  const record=records[topic];
  if(record.revision!==revision||id!==record.check.id)throw new LayoutGap("key","Check the object revision and exercise.");
  return topic==="inverse"?{text:"Add twice the second coordinate back to the first. Both orders give I.",result:undo}:
    {text:"The Hessian is diagonal with entries 8 and 0. The x and y axes give opposite signs. This is a saddle.",result:[[8,0],[0,0]]};
}
