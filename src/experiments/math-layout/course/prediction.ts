import { LayoutGap } from "../layout-values.ts";

export type Option=readonly [answer:string,reason:string];
export type Contrast={
  tests:string;question:string;correct:Option;alternatives:readonly Option[];
};

export function choices(item:Contrast,variant:number){
  const answers=[item.correct,...item.alternatives];
  if(!Number.isInteger(variant)||variant<0)throw new LayoutGap("variant","Use a nonnegative integer.");
  if(!item.tests||!item.question||answers.length<2||answers.some(([label,reason])=>!label.trim()||!reason.trim()))
    throw new LayoutGap("choices","Supply a question, a purpose, a key and an explained contrast.");
  if(new Set(answers.map(([label])=>label.trim())).size!==answers.length)
    throw new LayoutGap("choices","Give each answer a distinct visible value.");
  const offset=(variant+item.tests.length)%answers.length;
  const order=answers.slice(offset).concat(answers.slice(0,offset));
  return {
    labels:order.map(a=>a[0]),
    grade(index:number){
      const chosen=order[index];
      if(!Number.isInteger(index)||!chosen)throw new LayoutGap("answer","Choose one of the given responses.");
      return {right:chosen===item.correct,selected:chosen[0],explanation:chosen[1],
        answer:item.correct[0],reason:item.correct[1]};
    }
  };
}
