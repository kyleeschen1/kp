import { records } from "../night/example-records.ts";
import { exp,frac,part,role,row,sub,type Entry } from "./catalog.ts";

const methods={revision:"calculus.1",area:"Calculus"};
const fx=part("function","f"),point=part("point","x");
const derivative:Entry={
  ...methods,id:"calculus.derivative",title:"Derivative at a point",
  definition:"The limiting slope of secants through a fixed point, when the limit exists.",
  assumption:"Use a real function on an open interval around x. The two sides must give the same finite value.",
  limit:"At the origin the left slope of |x| is −1 and the right slope is 1.",
  roles:[role("function","Function","Evaluate the same function at two nearby inputs."),
    role("point","Point","Hold x fixed while the increment h tends to zero.")],
  forms:[["Derivative notation",row(exp(fx,"′"),"(",point,")")],
    ["From slopes",row({namedOperator:"lim",lower:"h→0"},frac(row(fx,"(",point,"+h)-",part("function","f","function.fixed"),"(",part("point","x","point.fixed"),")"),"h"))]],
  requires:[],readings:[["Inspect a limit","?view=macros&case=approach"],["Read velocity","?view=spring&level=calculus&role=v&at=98#teaching"]]
};
const inside=part("inner","g"),outside=part("outer","f");
const chain:Entry={
  ...methods,id:"calculus.chain",title:"Chain rule",
  definition:"The inner function changes its output, which becomes the input of the outer function. Multiply the two local rates.",
  assumption:"Differentiate g at x and f at g(x).",
  limit:"Differentiating just the outside of sin(x²) gives cos(x²). At x = 0 that predicts 1, while the derivative is zero.",
  roles:[role("inner","Inner function","Its output supplies the argument of the outer rate. Its own derivative is a separate factor."),
    role("outer","Outer function","Evaluate the derivative here at g(x), even after differentiating.")],
  forms:[["Derivative of a composition",row(frac("d","dx"),outside,"(",inside,"(x))")],
    ["Product of local rates",row(exp(outside,"′"),"(",inside,"(x))",exp(part("inner","g","inner.rate"),"′"),"(x)")]],
  requires:[["calculus.derivative","Apply one local rate after the other."]],
  readings:[["Read the chain rule backward","?view=rules&direction=reverse&factor=extra&at=250#worked"],["Match the inner derivative in a quotient","?view=integral&at=315"]]
};
const lower=part("lower","a"),upper=part("upper","b");
const integral:Entry={
  ...methods,id:"calculus.integral",title:"Definite integral",
  definition:"Signed accumulation between two endpoints. An antiderivative turns it into a difference.",
  assumption:"For this evaluation rule take f continuous on the interval with F′ = f.",
  limit:"Areas on opposite sides of the axis cancel in a signed integral. Total geometric area uses |f|.",
  roles:[role("upper","Final endpoint","This endpoint gives the positive term in the difference."),
    role("lower","Initial endpoint","Subtract the antiderivative at this endpoint.")],
  forms:[["Accumulation",row({operator:"int",lower,upper},"f(t)",{space:"thin"},"dt")],
    ["Net change",row("F(",upper,")-F(",lower,")")]],
  requires:[["calculus.derivative","Check that differentiating F returns f."]],
  readings:[["Move the upper endpoint","?view=area&at=500"],["Inspect a bound variable","?view=macros&case=work"]]
};
const algebra={revision:"linear.1",area:"Linear algebra"};
const first=part("left","A"),second=part("right","B");
const product:Entry={
  ...algebra,id:"matrix.product",title:"Matrix product",
  definition:"Each output entry pairs a row of the left matrix with a column of the right matrix.",
  assumption:"A has n columns and B has n rows. The order here applies B first to column vectors.",
  limit:"Two rectangular matrices may multiply in only one order. For example, use shapes 2 × 3 and 3 × 4.",
  roles:[role("left","Left factor","Choose row i. Its n entries are the coefficients in the sum."),
    role("right","Right factor","Choose column j. Pair entries using the shared index k.")],
  forms:[["One entry",sub(row("(",first,second,")"),"ij")],
    ["Inner product",row({sumFrom:"k=1",to:"n"},sub(first,"ik"),sub(second,"kj"))]],
  requires:[],readings:[["Trace an entry through a block split","?view=lines&at=380"]]
};
const inv=records.inverse,hess=records.hessian;
const forward=part("forward","A"),undo=part("undo","B");
const inverse:Entry={
  ...algebra,id:inv.id,title:inv.title,revision:inv.revision,definition:inv.definition,
  assumption:inv.condition,limit:inv.failure,
  roles:[role("forward","Forward map","Send the input to its image. In the worked example A shears horizontally."),role("undo","Return map",inv.roles[1].meaning)],
  forms:[["Inverse notation",row(undo,"=",exp(forward,"-1"))],["Both orders",row(forward,undo,"=",part("undo","B","return.first"),part("forward","A","forward.last"),"=I")]],
  requires:[["matrix.product","Test both compositions against the identity."]],
  readings:[["Check the two products","night.html?view=object-records"],["Move and undo this shear","?view=matrix-path&map=shear&input=example&at=750"]]
};
const xy=part("mixed",sub("f","xy")),yx=part("mixed",sub("f","yx"),"mixed.yx");
const hessian:Entry={
  ...algebra,id:hess.id,title:hess.title,revision:hess.revision,definition:hess.definition,
  assumption:hess.condition+" Write u = (a,b)ᵀ.",limit:"Start with f(x,y) = x² + y⁴. "+hess.failure,
  roles:[role("mixed","Mixed partials","Equal here by continuity of the second partials. Both contribute to the cross term."),
    role("diagonal","Pure partials","Curvature along each coordinate direction at the chosen point.")],
  forms:[["Second derivative matrix",row("H=",{matrix:[[part("diagonal",sub("f","xx")),xy],[yx,part("diagonal",sub("f","yy"),"diagonal.y")]]})],
    ["Action on a direction",row(exp("u","T"),"Hu=",part("diagonal",row(sub("f","xx"),exp("a"))),"+2",xy,"ab+",part("diagonal",row(sub("f","yy"),exp("b")),"diagonal.y"))]],
  requires:[["matrix.product","Read uᵀHu with u = (a,b)ᵀ."],["calculus.derivative","Differentiate the gradient one coordinate at a time."]],
  readings:[["Compare three functions with the same Hessian","night.html?view=curvature"]]
};
const mean=part("center","μ"),spread=part("spread","σ");
const score:Entry={
  id:"probability.standard",revision:"score.1",area:"Probability",title:"Standard score",
  definition:"Express a difference from the mean in units of the population standard deviation.",
  assumption:"Use a finite mean and a finite, positive standard deviation.",
  limit:"Standardizing a skewed variable keeps its skew. A standard score alone gives no normal tail probability.",
  roles:[role("center","Center","Subtract the mean to locate zero. Add it back to recover the original origin."),
    role("spread","Scale","One standard deviation in the original units corresponds to one unit on the z scale.")],
  forms:[["Standardize",row("z=",frac(row("x-",mean),spread))],["Recover the measurement",row("x=",mean,"+",spread,"z")]],
  requires:[],readings:[]
};
const price=part("price","P"),quantity=part("quantity","Q");
const market:Entry={
  id:"market.demand",revision:"demand.1",area:"Economics",title:"Linear demand",
  definition:"Read the same demand schedule as a price at each quantity or a quantity at each price.",
  assumption:"Use a positive intercept A, a slope of −1 in these units and quantities between zero and A.",
  limit:"This line alone leaves the transaction price undetermined. A cost curve and a model of the sellers matter.",
  roles:[role("price","Price","Amount paid per unit, the vertical coordinate."),
    role("quantity","Quantity","Total purchases per period, the horizontal coordinate.")],
  forms:[["Inverse demand",row(price,"=A-",quantity)],["Direct demand",row(quantity,"=A-",price)]],requires:[],
  readings:[["Compare decisions on one demand curve","night.html?view=market"]]
};
export const methodsCatalog=[derivative,chain,integral,product,inverse,hessian,score,market] as const;
