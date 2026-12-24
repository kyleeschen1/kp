import { dictionary, type SymbolName } from "./spring-math.ts";
import { energyTerms,quantities,type Energy } from "./energy.ts";
import { exp,frac,part,role,row,sub,type Entry } from "./catalog.ts";

const meta={area:"Mechanics",revision:"spring.1"};
const spring=(symbol:SymbolName)=>["Find "+symbol+" in the moving spring","?view=spring&level=equation&role="+symbol+"&at=98#teaching"] as const;
const named=(name:keyof typeof quantities)=>{
  const [,title,unit,explanation]=dictionary[name];
  return role(name,title,explanation+" Measured in "+unit+".",quantities[name].id);
};
const x=part("x","x"),v=part("v","v"),m=part("m","m"),k=part("k","k");
function quantity(q:keyof typeof quantities,forms:Entry["forms"],assumption:string,limit:string):Entry{
  const p=named(q);
  return {...meta,id:quantities[q].id,title:p.name,definition:p.meaning,assumption,limit,
    roles:[role(q,p.name,p.meaning)],forms,requires:[],readings:[spring(q)]};
}

function energy(term:Energy):Entry{
  const spec=energyTerms[term];
  const moving=term==="kinetic";
  const factor=moving?m:k,square=moving?v:x;
  const name=moving?"K":"U";
  return {...meta,id:spec.id,title:spec.label,
    definition:moving?"Motion contributes a nonnegative term in joules. Reversing the velocity keeps this energy.":
      "Stretching a linear spring through x stores the work represented by a triangle of width |x| and height k|x|.",
    assumption:spec.condition,
    limit:moving?"A body can have zero instantaneous velocity and nonzero acceleration.":
      "Doubling the stretch doubles the force magnitude and quadruples the stored energy.",
    roles:moving?[named("v"),named("m")]:[named("x"),named("k")],
    forms:[["One quotient",row(name,"=",frac(row(factor,exp(square)),"2"))],
      ["Half a product",row(name,"=",frac("1","2"),factor,square,"⋅",moving?part("v","v","v.second"):part("x","x","x.second"))]],requires:[],
    readings:[["Trace the original writing","?view=macros&case="+(moving?"sum&part=0":"alias&part=2")],spring(moving?"v":"x")]};
}

const potential=part("stored","U"),motion=part("motion","K");
const restoring=part("force","F");
export const mechanics:readonly Entry[]=[
  {...meta,id:"spring.energy",title:dictionary.E[1],definition:dictionary.E[3],
    assumption:"Use one mass and an ideal linear spring. Their total mechanical energy stays constant without external work or dissipation.",
    limit:"With damping, mechanical energy changes even though the two terms still describe the energy of the moving mass and spring.",
    roles:[role("stored","Elastic energy","Stored in deformation. Largest at the extremes in free motion.",energyTerms.elastic.id),
      role("motion","Kinetic energy","Largest at the center when there is no dissipation.",energyTerms.kinetic.id)],
    forms:[["Two contributions",row("E=",motion,"+",potential)],
      ["In measured quantities",row("E=",part("motion",frac(row("m",exp("v")),"2")),"+",part("stored",frac(row("k",exp("x")),"2")))]],
    requires:[],readings:[spring("E"),["Inspect both terms","?view=macros&case=sum"],["Compare damping","?view=loss&level=energy&at=240"]]},
  energy("elastic"),energy("kinetic"),
  quantity("x",[["Displacement",row(x,"=",sub("p","1"),"-",sub("p","0"))],["With a time argument",row(x,"(t)=p(t)-",sub("p","0"))]],
    "Here p₁ is the current position and p₀ is the fixed equilibrium position. Choose right as positive.",
    "On a return trip the distance traveled continues to increase while displacement can decrease."),
  quantity("v",[["Slope",row(v,"=",frac("dx","dt"))],["Limit of secant slopes",row(v,"(t)=",{namedOperator:"lim",lower:"h→0"},frac("x(t+h)-x(t)","h"))]],
    "Use differentiable position at this time. The two forms show the same instantaneous velocity.",
    "The speed is |v|. A velocity of −2 m/s has speed 2 m/s."),
  quantity("k",[["From restoring force",row(k,"=",frac("-F","x"))],["From stored energy",row(k,"=",frac("2U",exp("x")))]],
    "Choose a nonzero displacement from equilibrium of a linear spring. Measure U from zero at equilibrium.",
    "At equilibrium the force is zero for every stiffness. This single measurement cannot identify k."),
  quantity("m",[["From momentum",row(m,"=",frac("p","v"))],["From kinetic energy",row(m,"=",frac("2K",exp("v")))]],
    "Use classical motion along one line, with nonzero velocity and momentum p in the same frame.",
    "A stationary body has zero momentum regardless of its mass."),
  {...meta,id:"spring.force",title:dictionary.F[1],definition:dictionary.F[3],
    assumption:"The linear restoring force is measured relative to a fixed equilibrium.",
    limit:"The total force also includes any drag or external drive.",
    roles:[named("x"),named("k"),role("force","Restoring force","The minus sign reverses the direction of displacement.")],
    forms:[["Restoring force",row(restoring,"=-",k,x)],["Balanced terms",row(restoring,"+",k,x,"=0")]],
    requires:[],readings:[spring("F")]},
  {...meta,id:"spring.equation",title:"Free oscillator",definition:"Recover acceleration from the restoring force at each displacement.",
    assumption:"No damping or forcing. Mass and stiffness are positive constants.",
    limit:"The equation alone admits many motions. A displacement and a velocity at release select one.",
    roles:[role("inertia","Inertia","Mass times the second time derivative of displacement."),
      role("return","Restoring term","The spring force has the opposite sign on the right of the equation.", "spring.force")],
    forms:[["Force balance",row(part("inertia",row("m",frac(row(exp("d"),"x"),row("d",exp("t"))))),"+",part("return","kx"),"=0")],
      ["With acceleration",row(part("inertia","ma"),"=",part("return","-kx"))]],
    requires:[["calculus.derivative","Differentiate position twice to get acceleration."]],
    readings:[spring("a"),["Add a periodic force","?view=drive&level=engineering&at=653"]]}
];
