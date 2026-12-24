import type {Notation as N,Specimen} from "../cases.ts";
const row=(...members:N[]):N=>({row:members});
const frac=(numerator:N,denominator:N):N=>({numerator,denominator});
const index=(base:string,sub:N):N=>({base,sub});
const angles=(fenced:N):N=>({fenced,left:"⟨",right:"⟩"});
const vector=(id:string,n:number):N=>({matrix:Array.from({length:n},(_,i)=>[index(id,String(i+1))])});
const item=(id:string,title:string,question:string,notation:N):Specimen=>({id,title,question,notation});
const dx:N={space:"thin"};
const bounds:N={operator:"int",lower:index("a","i"),upper:index("b","i")};
const nested:N={base:"x",sup:{base:"x",sup:"x"},sub:index("j","k")};
const square={base:"x",sup:"2"};

export const adversarial:readonly Specimen[]=[
  item("angle","Inner product","Compare the distance from the points to the two baselines.",
    angles(row(frac("x","2"),",",frac("y","2")))),
  item("columns","Inner product of columns","Trace both corners. Switch to font-only angles to see the limit of the extracted face.",
    angles(row(vector("x",3),",",vector("y",3)))),
  item("long","Four coordinates","Are the two long diagonals as heavy as the short ones? Compare the bracket joins.",
    angles(row(vector("u",4),",",vector("v",4)))),
  item("bounds","Iterated integration","Find which pair of limits belongs to which stroke.",
    row(bounds,{operator:"int",lower:"0",upper:"x"},"xy",dx,"dy",dx,"dx")),
  item("region","An indexed region","Check both descenders on the lower limit.",
    row({operator:"iint",lower:index("D",index("j","k"))},{root:row(square,"+",{base:"y",sup:"2"})},dx,"dA")),
  item("volume","A volume","Compare the clearance between the final stroke, the capital V and the integrand.",
    row({operator:"iiint",lower:"V"},index("V","j"),dx,"dV")),
  item("contour","A closed path","Compare the loop with the axis of the fraction and the subscript.",
    row({operator:"oint",lower:index("C","j")},frac("1","z-1"),dx,"dz")),
  item("cramped","Limits in the exponent","Read the two small i’s, then inspect the script inside the radical.",
    {base:"e",sup:row("-",bounds,{root:nested},dx,"dx")}),
  item("neighbors","Italic neighbors","Inspect the letters inside the products, then the repeated products above and below.",
    row("PT+VV+Vb=",{base:"A",sup:"PT",sub:"Vb"})),
  item("powers","Three writing sizes","Check the x at each size and the clearance between j and the exponent.",
    row(nested,"+",{root:nested})),
  item("deep","Successive enclosures","Compare the smallest k at full and bounded sizes.",
    {root:{parentheses:{root:frac(nested,{parentheses:"x+1"})},index:"3"}}),
  item("high","Radical over a matrix","Inspect the roof joint, both square brackets and the degree.",
    {root:row({fn:"det"},{matrix:[["1","0","0"],["0","4","0"],["0","0","9"]]}),index:"3"}),
  item("mixed","Tall cells","Look down each column. A tall fraction in one row should leave room for the next.",
    {matrix:[[frac("1","x+1"),{root:"a"}],[index("x","i"),frac(square,"2")],["1","0"]]}),
  item("bars","Absolute values and norms","Does the closing bar run past its own fraction?",
    row({left:"∥",fenced:index("x","i"),right:"∥"},"+",{left:"|",fenced:frac("x","1+y"),right:"|"})),
  item("signs","Binary and unary minus","Compare the two sides of the subtraction with the leading minus signs.",
    row("-a",{part:"difference",notation:"-b"},"=",{parentheses:"-a"},"+","-b")),
  item("axis","Different heights on one line","Compare the equals sign with the fraction bar and the two baselines inside the radical.",
    row(frac("1",{root:"x+1"}),"=",{root:frac("1","x+1")})),
];
