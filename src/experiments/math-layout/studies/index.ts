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
    open:()=>import("./transfer.ts")}
];
