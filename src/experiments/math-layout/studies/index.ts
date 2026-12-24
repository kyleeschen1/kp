import type {Lesson} from "../course/index.ts";

export const studies:readonly Lesson[]=[
  {id:"clearance",area:"Equation motion",title:"When can the sum come down?",
    question:"Follow the opening parenthesis. Once it clears the right end of the fraction bar, the sum can leave the numerator.",
    open:()=>import("./clearance.ts")},
  {id:"spacing",area:"Equation motion",title:"Who owns the empty space?",
    question:"Move just past the cancellation. The symbols have gone, but the space they occupied can stay a little longer.",
    open:()=>import("./spacing.ts")},
  {id:"transfer",area:"Equation motion",title:"Where did this value come from?",
    question:"Carry a weight into a numerator or a signed change into a formula. A move empties its old place. A copy leaves the original behind.",
    open:()=>import("./transfer.ts")},
  {id:"enclose",area:"Type and scope",title:"What fits inside the call?",
    question:"Inspect the x at rest. Try a longer input, then release it and watch how the two sides receive it again.",
    open:()=>import("./enclose.ts")},
  {id:"structures",area:"Equation motion",title:"What changes with the structure?",
    question:"Compare each move with the two written readings. Some changes preserve the value. Others change what the symbols mean.",
    open:()=>import("./structures.ts")},
  {id:"optical",area:"Type and scope",title:"Is a superscript just a smaller letter?",
    question:"Watch the space reserved for each x. Then follow one copy of an exponent into the full-size coefficient of a derivative.",
    open:()=>import("./optical.ts")},
  {id:"tug",area:"Following a symbol",title:"Which 2 belongs to which index?",
    question:"Pick an index. In the middle term the two digits look identical. Only one of them changes as you move along the row.",
    open:()=>import("./tug.ts")},
  {id:"depth",area:"Following a symbol",title:"What gets squared?",
    question:"Choose a 2. Follow the base of that power as it lifts. Turn the layers or read the same structure flat.",
    open:()=>import("./depth.ts")}
];
