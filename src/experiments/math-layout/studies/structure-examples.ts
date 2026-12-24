import {row,part} from "../course/proof-tracks.ts";
import {orders} from "../course/composition.ts";
import type {Notation as N} from "../cases.ts";

type Example={
  title:string;question:string;change:string;before:string;after:string;
  expression:(after:boolean)=>N;
};
const add=part("add","+");
function determinant(after:boolean):N{
  const n=after?4:3;
  return {root:row({fn:"det"},{matrix:Array.from({length:n},(_,i)=>
    Array.from({length:n},(_,j)=>part(i===3||j===3?"entry."+i+j:"diag."+i+j,i===j?String((i+1)**2):"0")))})};
}

const f=orders.fg.outer.apply,g=orders.fg.inner.apply;
export function exchanged(after:boolean){
  return after?f(2/3)+g(1/2):f(1/2)+g(2/3);
}
export const examples={
  radical:{title:"Radical and brackets",question:"Read the determinant along its diagonal. The new 16 multiplies the determinant by 16. What happens to the square root?",
    change:"Keep the roof on the upper corner as the array grows.",
    before:"√(1 · 4 · 9) gives 6",after:"√(1 · 4 · 9 · 16) gives 24",expression:determinant},
  matrix:{title:"New row",question:"Each row gives a point. Make room below the first three for (4, 8). The two columns still share their centers.",
    change:"Watch the bottom edges of the brackets around the fourth row.",
    before:"Three points",after:"One more point",
    expression:after=>({matrix:Array.from({length:after?4:3},(_,i)=>
      [i+1,2*(i+1)].map((value,j)=>part((i===3?"entry.":"data.")+i+j,String(value))))})},
  fraction:{title:"Exchange the inputs",question:"Let f(t) = t² + t and g(t) = t + 1. Send one half from f to g. Carry both numerators with their denominators.",
    change:"One half passes above two thirds. The functions stay in place.",
    before:"Half in f gives 29/12 in total",after:"Half in g gives 47/18 in total",
    expression:after=>{
      const a=part("half",{numerator:"1",denominator:"2"});
      const b=part("thirds",{numerator:"2",denominator:"3"});
      return row("f",part("input.f",{parentheses:after?b:a}),add,"g",part("input.g",{parentheses:after?a:b}));
    }},
  power:{title:"What gets squared?",question:"Compare the results at x = 2 and y = 3. The superscript belongs to just one of the two terms.",
    change:"The exponent leaves y and attaches to x.",
    before:"Square y to get 2 + 9 = 11",after:"Square x to get 4 + 3 = 7",
    expression:after=>{
      const x=part("x","x"),y=part("y","y"),sup=part("square","2");
      return row(after?{base:x,sup}:x,add,after?y:{base:y,sup});
    }},
  limits:{title:"Limits and binding",question:"Sum xᵢ for i from 1 through n. Is the lower i still the one that tells you which entries to read?",
    change:"Move both limits. The subscript still refers to the same index.",
    before:"Limits at the side",after:"Limits above and below",
    expression:after=>row(part("sigma",{operator:"sum",limits:after?"stack":"side",
      upper:part("upper","n"),lower:part("lower","i=1")}),{base:"x",sub:part("index","i")})},
  brace:{title:"Group a sum",question:"Place the brace under two terms. Either pair can be added first when a, b and c are real numbers.",
    change:"Follow the brace. None of the three terms moves.",
    before:"Add a and b first",after:"Add b and c first",
    expression:()=>row(part("a","a"),"+",part("b","b"),"+",part("c","c"))},
  absolute:{title:"Absolute value",question:"Try taking the absolute value before and after adding one. The closing bar decides which operations come first.",
    change:"Move the last addition inside the bars.",
    before:"Take |−3|, then add 1 for 4",after:"Take |−2| for 2",
    expression:after=>{
      const diff=part("diff","2-5"),one=part("increment","+1");
      return after?part("absolute",{fenced:row(diff,one),left:"|",right:"|"}):
        row(part("absolute",{fenced:diff,left:"|",right:"|"}),one);
    }},
  balance:{title:"Balance at equality",question:"Solve for x by subtracting two on both sides. Keep the equals sign in the same place as the two sides make room.",
    change:"Subtract 2 on the left and on the right together.",
    before:"x = 3 makes both sides 5",after:"x = 3 makes both sides 3",
    expression:after=>row(part("lhs","x+2"),...after?[part("entry.left","-2")]:[],
      part("equals","="),part("rhs","5"),...after?[part("entry.right","-2")]:[])}
} satisfies Record<string,Example>;
export type Structure=keyof typeof examples;
export const isStructure=(name:string):name is Structure=>Object.hasOwn(examples,name);
