import type { Notation,Specimen } from "../cases.ts";

const frac=(numerator:Notation,denominator:Notation):Notation=>({numerator,denominator});
const row=(...items:Notation[]):Notation=>({row:items});
const part=(name:string,notation:Notation):Notation=>({part:name,notation});
const indexedAt=(occurrence:string):Notation=>({base:part("coordinate",{occurrence,glyph:"x"}),sub:{base:"i",sub:"j"},sup:"2"});
const indexed=indexedAt("sample.x");
const family:Notation={root:row(indexed,"+",{base:"y",sub:"k",sup:"2"}),index:"n+1"};
const tower=frac(row("1+",{root:frac("a","b"),index:"3"}),row("1+",frac("p",row("q+",frac("u","v")))));
const skew=frac({root:frac(row("1+",frac("a","b")),row("1-",frac("c","d"))),index:"5"},"t");

export const tallCases:readonly Specimen[]=[
  {id:"degrees",title:"One root inside another",
    question:"Inspect x, then i and j. Compare the two root indices and the join between each sign and its roof.",
    notation:row("R=",part("distance",{index:"3",root:frac(row("1+",part("inner",family)),row("1+",{base:"t",sup:"2"}))}))},
  {id:"interval",title:"A half-open interval",
    question:"The left boundary is included, the right boundary is excluded. Do the dissimilar fences cover the same height?",
    notation:row("I=",{left:"[",fenced:row("0,",part("endpoint",skew)),right:")"})},
  {id:"extensions",title:"A tall radical and a brace",
    question:"The center of the brace stays on the math axis. Look closely at the middle of the sign and both upper corners.",
    notation:row("A=",{left:"{",fenced:part("member",{root:tower,index:"k+1"}),right:"}"})},
  {id:"floors",title:"Two unfinished edges",
    question:"Compare the top edges of the floors and the lower edges of the ceilings. They have different extension recipes.",
    notation:row({left:"⌊",fenced:tower,right:"⌋"},"+",{left:"⌈",fenced:skew,right:"⌉"})},
  {id:"levels",title:"Limits, variable and scripts",
    question:"Compare where the lower limit begins on a slanted operator with the start of the upper limit.",
    notation:row({operator:"int",lower:{base:"a",sub:"i"},upper:{base:"b",sup:"2"}},
      {parentheses:frac({root:indexed},{root:row("1+",{base:"x",sup:"2"})})},{space:"thin"},"dx")},
  {id:"columns",title:"Roots in a tall matrix",
    question:"The matrix shares the same bracket construction. Compare the two indexed entries and the clearances between rows.",
    notation:{matrix:[[indexedAt("first.x"),family],[frac("x","y"),"1"],["0",{root:frac("a","b")}],["a","b"],["1","0"]]}},
  {id:"deep",title:"A chain of nested enclosures",
    question:"Compare the full, repeated and bounded reductions. Which one keeps the second script readable?",
    notation:row("s=",{parentheses:{root:{parentheses:{root:row("1+",{root:family,index:"4"})}},index:"3"}})}
];
