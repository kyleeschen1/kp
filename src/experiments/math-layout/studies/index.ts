import type {Lesson} from "../course/index.ts";

export const studies:readonly Lesson[]=[
  {id:"clearance",area:"Equation motion",title:"When can the sum come down?",
    question:"Follow the opening parenthesis. Once it clears the right end of the fraction bar, the sum can leave the numerator.",
    open:()=>import("./clearance.ts")},
  {id:"spacing",area:"Equation motion",title:"Who owns the empty space?",
    question:"Move just past the cancellation. The symbols have gone, but the space they occupied can stay a little longer.",
    open:()=>import("./spacing.ts")}
];
