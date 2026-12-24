import type { Energy } from "../course/energy.ts";
import { derivative,infiniteTarget,type Calculus,type Integral,type Limit } from "./calculus.ts";
import { LatexParseError } from "../../../math/latex-parser.ts";
import { tokenizeLatex, type LatexNotationToken as Token } from "../../../math/latex-tokenizer.ts";
import { attachSpaces, type SpaceAt } from "./spaces.ts";

export type Span = { start: number; end: number };
export type Name = Span & { kind: "name"; name: string };
export type Macro=Span & {kind:"macro"; name:Energy; command:Span; factor:Name; squared:Name};
export type Written = {spaces?:SpaceAt[]} & (Macro | Name | Calculus | Span & (
  | { kind:"symbol"; name:"∞"|"∂"|"upright" }
  | { kind: "number"; literal: string }
  | { kind: "negate"; body: Written }
  | { kind: "group"; fence: "sized" | "round" | "braces"; body: Written }
  | { kind: "call"; name: "sin" | "cos" | "ln" | "det"; argument: Written }
  | { kind: "pair"; op: "+" | "-" | "*" | "/" | "=" | "adjacent"; left: Written; right: Written }
  | { kind: "fraction"; numerator: Written; denominator: Written }
  | { kind: "root"; body: Written; index?: Written }
  | { kind: "script"; base: Written; sup?: Written; sub?: Written }
  | { kind: "sum"; binder: Name; lower: Written; upper: Written; body: Written }
  | { kind: "matrix"; rows: Written[][] }
  | { kind: "phantom"; body: Written }
  | { kind: "empty" }
));

function fail(token: Token, expected: string): never {
  throw new LatexParseError("Expected " + expected + ".", token.offset, expected);
}

// A course can declare a whole name. In the elementary convention every
// other letter is a separate occurrence, including both letters in ab.
function tokens(input: string, names: ReadonlySet<string>) {
  const result: Token[] = [];
  const spaces:{offset:number;index:number}[]=[];
  let environment = false;
  for (const token of tokenizeLatex(input, "notation")) {
    if(token.kind==="separator"&&token.value==="\\,"){
      spaces.push({offset:token.offset,index:result.length});
      continue;
    }
    if (token.kind === "command" && ["begin", "end"].includes(token.value)) environment = true;
    if (token.kind === "identifier" && !environment && !names.has(token.value)) {
      if (["sin", "cos", "ln", "tan", "log", "sqrt", "exp"].includes(token.value))
        fail(token, "a function command or an explicitly declared name");
      [...token.value].forEach((value, i) => result.push({ kind: "identifier", value, offset: token.offset + i }));
    } else result.push(token);
    if (token.kind === "identifier") environment = false;
  }
  if(result.length+spaces.length>384){
    const excess=[...result,...spaces].sort((a,b)=>a.offset-b.offset)[383]!;
    throw new LatexParseError("Expected at most 383 tokens.",excess.offset,"at most 383 tokens");
  }
  return {items:result,spaces};
}

function atom(token: Token) {
  return token.kind === "number" || token.kind === "identifier" || token.kind === "leftParen" ||
    token.kind === "leftBrace" || (token.kind === "command" && !["right", "end"].includes(token.value));
}

// One pass builds a concrete expression with exclusive end offsets. Only
// notation owned by this lab enters here. No rendered string is reparsed.
class Reader {
  readonly input: string;
  readonly items: Token[];
  readonly spaces: ReturnType<typeof tokens>["spaces"];
  pos = 0;
  depth = 0;
  region = 0;
  differentialAt: number | undefined;
  approachAt: number | undefined;
  constructor(input: string, names: ReadonlySet<string>) {
    if (input.length > 1024) throw new LatexParseError("Use at most 1024 characters.", 1024, "shorter formula");
    this.input = input;
    const {items,spaces}=tokens(input,names);
    this.items=items;
    this.spaces=spaces;
  }
  get next(): Token { return this.items[this.pos]!; }
  get end() {
    const last = this.items[this.pos - 1]!;
    if (last.kind === "command") return last.offset + 1 + last.value.length;
    if (last.value === "*" && this.input[last.offset] === "\\") return last.offset + 5;
    return last.offset + last.value.length;
  }
  at(value: string) {
    return (this.next.kind === "command" ? "\\" : "") + this.next.value === value;
  }
  take(value: string) {
    if (!this.at(value)) fail(this.next, value || "the end of the expression");
    this.pos++;
  }
  read(): Written {
    const left = this.expression();
    const result = this.at("=") ? this.equality(left) : left;
    this.take("");
    if(this.spaces.length)attachSpaces(result,this.items,this.spaces);
    return result;
  }
  equality(left: Written): Written {
    this.take("=");
    return { kind: "pair", op: "=", left, right: this.expression(), start: left.start, end: this.end };
  }
  expression(min = 0): Written {
    if (++this.depth > 40) fail(this.next, "less deeply nested notation");
    let left = this.at("-") ? this.minus() : this.scripted();
    for (;;) {
      const token = this.next;
      if (this.region === this.differentialAt && this.differential()) break;
      const op = token.kind === "operator" ? token.value : atom(token) ? "adjacent" : undefined;
      if (!op || op === "^") break;
      // Preserve a possible call in 2f(x) so elaboration must resolve f.
      const nameGroup = op === "adjacent" && left.kind === "name" &&
        (token.kind === "leftParen" || this.at("\\left"));
      const rank = op === "+" || op === "-" ? 1 : nameGroup ? 3 : 2;
      if (rank < min) break;
      if (op !== "adjacent") this.pos++;
      else if (token.kind === "number" && left.kind !== "group")
        fail(token, "an explicit product before a numeric factor");
      const right = this.expression(rank + 1);
      left = { kind: "pair", left, right, op, start: left.start, end: this.end };
    }
    this.depth--;
    return left;
  }
  minus(): Written {
    const start = this.next.offset;
    this.take("-");
    return { kind: "negate", body: this.expression(3), start, end: this.end };
  }
  delimited(open: string, close: string, empty = false): Written {
    this.take(open);
    this.region++;
    const body = empty && this.at(close)
      ? { kind: "empty" as const, start: this.next.offset, end: this.next.offset } : this.expression();
    this.take(close);
    this.region--;
    return body;
  }
  scripted(): Written {
    const base = this.primary();
    if ((!this.at("^") && !this.at("_")) || this.sideSign()) return base;
    const scripts: { sub?: Written; sup?: Written } = {};
    while ((this.at("^") || this.at("_")) && !this.sideSign()) {
      const key = this.at("^") ? "sup" : "sub";
      if (scripts[key]) fail(this.next, "one script per side of a base");
      this.pos++;
      if (this.at("{")) scripts[key] = this.delimited("{", "}");
      else {
        const token = this.next;
        if ((token.kind !== "identifier" && token.kind !== "number") || token.value.length !== 1)
          fail(token, "a single script token or a braced expression");
        scripts[key] = this.primary();
      }
    }
    return { kind: "script", base, ...scripts, start: base.start, end: this.end };
  }
  primary(): Written {
    const token = this.next, start = token.offset;
    if (token.kind === "number") {
      if (!Number.isFinite(Number(token.value))) fail(token, "a finite number");
      this.pos++;
      return { kind: "number", literal: token.value, start, end: this.end };
    }
    if (token.kind === "identifier") {
      this.pos++;
      return { kind: "name", name: token.value, start, end: this.end };
    }
    if (this.at("{") || this.at("(") || this.at("\\left")) {
      const sized = this.at("\\left"), braces = this.at("{");
      if (sized) this.pos++;
      const body = this.delimited(braces ? "{" : "(", braces ? "}" : sized ? "\\right" : ")");
      if (sized) this.take(")");
      return { kind: "group", fence: braces ? "braces" : sized ? "sized" : "round", body, start, end: this.end };
    }
    if (token.kind !== "command") fail(token, "a number, name, group or supported math command");
    this.pos++;
    switch (token.value) {
      case "elastic": case "kinetic": {
        const command={start,end:this.end};
        const argument=():Name=>{
          const at=this.next;
          const name=this.delimited("{","}");
          if(name.kind!=="name")fail(at,"one declared quantity in braces");
          return name;
        };
        return {kind:"macro",name:token.value,command,factor:argument(),squared:argument(),start,end:this.end};
      }
      case "frac": {
        const numerator=this.delimited("{","}",true), denominator=this.delimited("{","}");
        return derivative(start,this.end,numerator,denominator,()=>this.expression(2)) ??
          {kind:"fraction",numerator,denominator,start,end:this.end};
      }
      case "int": return this.integral(start);
      case "lim": return this.limit(start);
      case "partial": return {kind:"symbol",name:"∂",start,end:this.end};
      case "infty": return {kind:"symbol",name:"∞",start,end:this.end};
      case "mathrm": {
        this.take("{");this.take("d");this.take("}");
        return {kind:"symbol",name:"upright",start,end:this.end};
      }
      case "sqrt": {
        const index = this.at("[") ? this.delimited("[", "]") : undefined;
        return { kind: "root", ...(index ? { index } : {}), body: this.delimited("{", "}"), start, end: this.end };
      }
      case "sin": case "cos": case "ln": case "det": {
        const argument = this.at("(") || this.at("{") || this.at("\\left") ? this.primary() : this.expression(3);
        return { kind: "call", name: token.value, argument, start, end: this.end };
      }
      case "phantom": return { kind: "phantom", body: this.delimited("{", "}"), start, end: this.end };
      case "begin": return this.matrix(start);
      case "sum": return this.sum(start);
      default: throw new LatexParseError("Unsupported command \\" + token.value + ".", start, "supported math command");
    }
  }
  differential(){
    if(this.at("d"))return this.items[this.pos+1]?.kind==="identifier";
    return this.at("\\mathrm")&&this.items[this.pos+1]?.value==="{"&&
      this.items[this.pos+2]?.value==="d"&&this.items[this.pos+3]?.value==="}";
  }
  integral(start:number):Integral {
    const operator={start,end:this.end};
    let lower:Written|undefined,upper:Written|undefined;
    while(this.at("_")||this.at("^")){
      const low=this.at("_");
      if(low?lower:upper)fail(this.next,"one limit on each side of the integral");
      this.pos++;
      const value=this.at("{")?this.delimited("{","}"):this.primary();
      if(low)lower=value;else upper=value;
    }
    if(Boolean(lower)!==Boolean(upper))fail(this.next,"both integration limits or neither");
    const outer=this.differentialAt;
    this.differentialAt=this.region;
    const implicitOne=this.differential();
    const body:Written=implicitOne?
      {kind:"number",literal:"1",start:this.next.offset,end:this.next.offset}:this.expression();
    this.differentialAt=outer;
    if(!this.differential())fail(this.next,"a differential such as dx to close this integral");
    const marker=this.primary();
    const at=this.next,variable=this.primary();
    if(variable.kind!=="name")fail(at,"the integration variable");
    return {kind:"integral",operator,start,end:this.end,variable,body,implicitOne,
      differential:{start:marker.start,end:marker.end,glyph:marker.kind==="name"?"d":"upright"},
      ...(lower&&upper?{limits:{lower,upper}}:{})};
  }
  sideSign(){
    if(this.approachAt!==this.region||!this.at("^"))return false;
    const braced=this.items[this.pos+1]?.value==="{";
    const sign=this.items[this.pos+(braced?2:1)]?.value;
    return (sign==="+"||sign==="-")&&this.items[this.pos+(braced?3:2)]?.value==="}";
  }
  limit(start:number):Limit{
    const operator={start,end:this.end};
    this.take("_");this.take("{");
    const at=this.next,variable=this.primary();
    if(variable.kind!=="name")fail(at,"a variable before the approach arrow");
    const pos=this.next.offset;
    this.take(this.at("\\rightarrow")?"\\rightarrow":"\\to");
    const arrow={start:pos,end:this.end};
    this.region++;
    const outer=this.approachAt;
    this.approachAt=this.region;
    const target=this.expression();
    let side:Limit["side"]="both",sideSpan:Span|undefined;
    if(this.sideSign()){
      if(infiniteTarget(target))fail(this.next,"an infinite target without a side marker");
      const begin=this.next.offset;
      this.take("^");
      const braced=this.at("{");if(braced)this.take("{");
      side=this.at("+")?"right":"left";this.pos++;
      if(braced)this.take("}");
      sideSpan={start:begin,end:this.end};
    }
    this.approachAt=outer;this.region--;
    this.take("}");
    const body=this.expression(2);
    return {kind:"limit",operator,variable,arrow,target,side,...(sideSpan?{sideSpan}:{}),body,start,end:this.end};
  }
  matrix(start: number): Written {
    this.region++;
    this.take("{"); this.take("bmatrix"); this.take("}");
    const rows: Written[][] = [];
    for (;;) {
      const first = this.next;
      const cells = [this.expression()];
      while (this.at("&")) {
        this.pos++;
        cells.push(this.expression());
      }
      if (rows.length && cells.length !== rows[0]!.length) fail(first, "equal column counts");
      rows.push(cells);
      if (!this.at("\\\\")) break;
      this.pos++;
    }
    this.take("\\end"); this.take("{"); this.take("bmatrix"); this.take("}");
    this.region--;
    return { kind: "matrix", rows, start, end: this.end };
  }
  sum(start: number): Written {
    this.take("_"); this.take("{");
    const name = this.next;
    const binder = this.primary();
    if (binder.kind !== "name") fail(name, "one index name");
    this.take("=");
    const lower = this.expression();
    this.take("}"); this.take("^");
    const upper = this.at("{") ? this.delimited("{", "}") : this.primary();
    // Addition ends an ungrouped summand. Multiplicative factors belong to it.
    return { kind: "sum", binder, lower, upper, body: this.expression(2), start, end: this.end };
  }
}

export function readWritten(source: string, names: ReadonlySet<string> = new Set()): Written {
  return new Reader(source, names).read();
}
