import {exp,frac,part,role,row,sub,type Entry} from "../course/catalog.ts";
import {bins} from "../night/four-sample.ts";

const unit=part("unit","i"),sign=part("turn","-");
const rotation:Entry={
  id:"complex.turn",area:"Complex numbers",revision:"turn.1",title:"Clockwise quarter turn",
  definition:"Multiplying by −i rotates a complex number a quarter turn clockwise while keeping its length.",
  assumption:"Use the real axis to the right and the imaginary axis upward. Here i² = −1.",
  limit:"The positive imaginary unit takes 1 upward. A clockwise turn takes 1 downward.",
  roles:[role("unit","Imaginary unit","Multiplying by i alone turns counterclockwise."),
    role("turn","Clockwise sign","The minus sign reverses the direction of this quarter turn.")],
  forms:[["Multiplier",row("w=",sign,unit)],["On real and imaginary parts",row("w(a+bi)=b",sign,"a",unit)]],
  requires:[],readings:[["Follow the turns","night.html?view=spectrum"]]
};
const index=part("index","n"),k=part("bin","k");
function dft(compact:boolean){
  const count=String(bins.length);
  const factors=row(part("bin","k","weight.bin"),part("index","n","weight.index"));
  const turn=compact?exp("(-i)",factors):exp("e",frac(row("-2πi",factors),count));
  return row(sub(part("coefficient","X"),k),"=",{sumFrom:row(index,"=0"),to:String(bins.length-1)},
    sub(part("sample","x"),part("index","n","samples.index")),part("turn",turn));
}
const fourier:Entry={
  id:"fourier.four",area:"Signals",revision:"dft.1",title:"Four-sample discrete Fourier transform",
  definition:"Each sample weights a turn in the complex plane. The sum of these contributions is one complex coefficient.",
  assumption:"Use four equally spaced samples, a negative exponent and no division by four in the forward transform. Bins run from 0 to 3.",
  limit:"Moving the samples one place in a circle can change the phase while leaving all four magnitudes unchanged.",
  roles:[
    role("turn","Rotation","In bin k, sample n gets k times n clockwise quarter turns. Four such turns bring the weight back to 1.","complex.turn"),
    role("sample","Sample","The lowercase x supplies the signed weight of each term."),
    role("index","Sample index","The same local n chooses the sample and the turn. The sum runs over all four positions."),
    role("bin","Frequency bin","Hold k fixed for one coefficient. The corresponding frequency in hertz also needs a sample rate."),
    role("coefficient","Coefficient","The uppercase X is the sum, with real and imaginary parts. Magnitude alone discards its direction.")],
  forms:[["Complex exponential",dft(false)],["Quarter turns",dft(true)]],
  requires:[],readings:[["Watch the four contributions","night.html?view=spectrum"]]
};
const x=part("variable","x"),h=part("half","h");
const binomial:Entry={
  id:"algebra.binomial",area:"Algebra",revision:"square.1",title:"Square of a sum",
  definition:"A square multiplies the whole sum by itself. Two copies of the cross product appear.",
  assumption:"Here x and h are real numbers. Multiplication commutes.",
  limit:"For matrices, the cross products AB and BA can differ. Combining them as 2AB needs another condition.",
  roles:[role("variable","Variable","The first term contributes its square and one factor of each cross term."),
    role("half","Shift","The second term contributes its square. It also occurs twice in the cross products.")],
  forms:[["Grouped",exp(row("(",x,"+",h,")"))],["Expanded",row(exp(x),"+2",h,part("variable","x","linear"),"+",exp(part("half","h","last")))]],
  requires:[],readings:[["Try a quadratic","?view=square"]]
};
const b=part("linear","b"),c=part("constant","c");
const complete:Entry={
  id:"complete.square",area:"Algebra",revision:"complete.1",title:"Completing the square",
  definition:"Take half the coefficient of the linear term. Its square completes the three terms of a binomial square. Subtract it again to keep the value.",
  assumption:"These are real scalars with leading coefficient 1. For a different nonzero leading coefficient, factor it out first.",
  limit:"Adding the square of the shift without removing it changes the polynomial, even if the new square has the intended linear term.",
  roles:[role("linear","Linear coefficient","To obtain bx from 2hx choose h = b/2. The shift also determines the correction.","algebra.binomial"),
    role("constant","Original constant","Keep c and subtract the square supplied to make the group.")],
  forms:[["Polynomial",row(exp("x"),"+",b,"x+",c)],
    ["Square and correction",row(exp({parentheses:row("x+",frac(b,"2"))}),"+",c,"-",frac(exp(part("linear","b","correction")),"4"))]],
  requires:[],readings:[["Follow the insertion of 9","?view=square&at=300"]]
};
const arg=part("input","x"),inner=part("inner","g"),outer=part("outer","f");
const composition:Entry={
  id:"function.composition",area:"Functions",revision:"composition.1",title:"Composition of functions",
  definition:"The first function takes the input. Its output becomes the whole argument of the second function.",
  assumption:"Use x in the domain of g and g(x) in the domain of f. In this example f(t) = t² + t and g(t) = t + 1 on the reals.",
  limit:"Reversing the order changes the question. At 2, f(g(2)) is 12 and g(f(2)) is 7.",
  roles:[role("input","Input","The input x goes into the inner rule."),
    role("inner","Inner rule","The call g(x) adds one. Its output supplies both positions in f."),
    role("outer","Outer rule","Square the whole argument and add that same argument.")],
  forms:[["Nested call",row(outer,"(",inner,"(",arg,"))")],
    ["After substitution",part("outer",row(exp(part("inner",row("(",arg,"+1)"))),"+",
      part("inner",row("(",part("input","x","second"),"+1)"),"again")))]],
  requires:[],readings:[["Swap the order","?view=substitute&order=fg&at=500"]]
};
const g=part("inner","g(x)"),F=part("primitive","F"),rate=part("rate",row(exp("g","′"),"(x)"));
const substitute:Entry={
  id:"calculus.substitution",area:"Calculus",revision:"substitution.1",title:"Substitution in an integral",
  definition:"Use the chain rule backward. The derivative of the inner expression must also be accounted for.",
  assumption:"On an interval take g continuously differentiable, and F′ = f on an interval containing its range.",
  limit:"In (2x + 1)/(1 + x²), the extra 1 is left over after accounting for the derivative of the denominator.",
  roles:[role("inner","Inner expression","Use g(x) as one unit. Its derivative multiplies the integrand."),
    role("rate","Inner derivative","Check the extra factor from the chain rule. Keep any remainder separate."),
    role("primitive","Antiderivative","Choose F with derivative f. The constant may vary across disjoint intervals.")],
  forms:[["Check by differentiation",row(frac("d","dx"),F,"(",g,")=f(",part("inner","g(x)","again"),")",rate)],
    ["Integrate",row({operator:"int"},"f(",g,")",rate,{space:"thin"},"dx=",F,"(",part("inner","g(x)","again"),")+C")]],
  requires:[["calculus.chain","Differentiating F(g(x)) recovers both factors."]],readings:[["Keep the remainder","?view=integral&at=315"]]
};
const elastic=part("elastic","kx"),drag=part("drag","cv");
const damped:Entry={
  id:"spring.damped",area:"Mechanics",revision:"drag.1",title:"Oscillator with linear drag",
  definition:"The restoring force opposes displacement and a second force opposes velocity. Both contribute to acceleration.",
  assumption:"Use the same fixed equilibrium with positive m, k and drag coefficient c. No outside drive.",
  limit:"An instant of zero velocity removes the drag force at that instant. It does not give a conserved mechanical energy over the whole motion.",
  roles:[role("elastic","Restoring term","Its sign reverses when displacement changes sign.","spring.force"),
    role("drag","Drag term","The signed force is −cv. Its power is −cv².","spring.v")],
  forms:[["Balance",row("ma+",drag,"+",elastic,"=0")],["Forces",row("ma=-",elastic,"-",drag)]],
  requires:[],readings:[["Compare different drag coefficients","?view=loss&zeta=0.4"]]
};
const speed=part("signed","v"),axis=part("axis","u");
const component:Entry={
  id:"mechanics.component",area:"Mechanics",revision:"track.1",title:"Velocity along a track",
  definition:"A signed component and a fixed positive direction together specify velocity on a straight track.",
  assumption:"Here V and u are vectors. The unit vector u points along the track and the velocity V is parallel to it.",
  limit:"On a plane the component V ⋅ u alone discards any motion perpendicular to u.",
  roles:[role("signed","Signed component","A negative number means motion against the chosen positive direction.","spring.v"),
    role("axis","Positive direction","Use a fixed vector of length one. Switching the direction also reverses the component.")],
  forms:[["Velocity vector",row("V=",speed,axis)],["Extract the component",row(speed,"=V⋅",axis)]],
  requires:[],readings:[["Read the signed velocity","?view=spring&role=v&at=250"]]
};
export const moreObjects=[fourier,rotation,composition,binomial,complete,substitute,damped,component] as const;
