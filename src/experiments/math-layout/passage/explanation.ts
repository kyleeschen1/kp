import {orders} from "../course/composition.ts";
import {LayoutGap} from "../layout-values.ts";
import type {Choice} from "./syntax.ts";

type Rule="f"|"g";
type Reading={say:string;syntax:string;meaning:string};
function describe(c:Choice,rule:Rule,def:boolean):Reading{
  const {symbol:s,site,part}=c;
  const body=site>=0&&orders.fg.sites[site]!.body===part;
  if(part==="square"||s==="2")return {
    say:part==="square"?"The entire first input, squared":"Squared",
    syntax:"A raised 2 acts on the complete base to its left. Read the closing parenthesis back to its opening partner.",
    meaning:"Multiply the first input by itself. The term after the outer plus stays outside the square."};
  if(part==="apply")return {
    say:s+" of "+(def?"t":s==="f"?"g of x":"x"),
    syntax:def?"On the left of this definition, t names the input of "+s+".":
      "A declared function immediately followed by parentheses receives the expression between them as its input.",
    meaning:"The space between the name and the opening parenthesis means application. A scalar in the same position could mean multiplication."};
  if(s==="f"||s==="g")return {
    say:s==="f"?"Eff":"Gee",syntax:"This name denotes a function on real numbers. The parentheses after its name mark the argument.",
    meaning:s==="f"?"Square the input, then add the same input again.":"Take one input and add one."};
  if(s==="("||s===")")return {
    say:s==="("? "Open parenthesis":"Close parenthesis",
    syntax:body?"The matching parentheses make the sum one group.":"This pair marks the boundary of a function’s input.",
    meaning:body?(site===0?"The square acts on x + 1 as a whole.":"The second sum is added in full. Its parentheses show where it came from."):
      def?"The local name t stands for any real input.":rule==="f"?
        "Everything inside this pair goes to f, including the inner call.":"The x inside this pair goes to g."};
  if(s==="x")return {
    say:"Ex",syntax:"This is the free input to the composition. Every occurrence of x takes the same real value.",
    meaning:body?"Replacing g(x) exposes the addition that g performs. The input is still x.":"The input of g is x. The input of f is the result g(x)."};
  if(s==="t")return {
    say:"Tee",syntax:"The t between the parentheses introduces a local parameter. Each t on this rule’s right side refers back to it.",
    meaning:"A rule may rename t throughout. The t in the other definition belongs to that other function."};
  if(s==="+")return {
    say:"Plus",syntax:"Binary addition combines a left term with a right term.",
    meaning:rule==="f"?"Add the unsquared copy to the squared copy.":"Increase this input by one before using the result in f."};
  if(s==="1")return {say:"One",syntax:"A literal number is a constant.",meaning:"The one in g stays fixed as the input varies."};
  if(s==="=")return {say:"Equals",syntax:"Both sides have the same value for every allowed input.",
    meaning:"Here the right side gives the rule that defines the function on the left."};
  throw new LayoutGap(c.key,"This symbol needs its own explanation.");
}

export function explain(c:Choice,x:number){
  if(!Number.isFinite(x))throw new LayoutGap("input","Choose a real input.");
  const def=c.part==="definition.f"||c.part==="definition.g";
  const rule:Rule=c.part==="definition.g"||c.site!==-1&&c.part!=="square"?"g":"f";
  const slot=c.site<0?undefined:orders.fg.sites[c.site];
  const {inner,result}=orders.fg.at(x);
  if(!Number.isFinite(result))throw new LayoutGap("input","Use a smaller input for the numerical reading.");
  const job=c.first?"Evaluate g once. Its result will replace both occurrences of t in f.":
    c.site===0?"The whole value g(x) replaces the t under the square in f.":
    "The whole value g(x) replaces the t after the plus in f. Add x + 1 once without squaring it.";
  const binding=slot?job:rule==="f"?"In f, the two uses of t share the same input.":"In g, the local t receives x.";
  const expansion=rule==="g"?"g(x) = x + 1":"f(t) = t² + t";
  const example=rule==="g"?`At x = ${x}, g(x) = ${inner}.`:`At x = ${x}, f receives ${inner}. The result is ${result}.`;
  const applied=slot&&!c.first?(c.site===0?` It contributes ${inner**2} after squaring.`:` It contributes ${inner} directly.`):"";
  return {...describe(c,rule,def),rule,binding,expansion,example:example+applied,
    first:slot?"Both uses begin with the single g(x) inside f.":"This notation appears in the rule for "+rule+"."};
}
