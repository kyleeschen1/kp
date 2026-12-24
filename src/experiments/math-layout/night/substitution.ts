import { LayoutGap } from "../layout-values.ts";

export const denominator = {
  id: "positive-quadratic.1",
  q: (x: number) => (x + 1)**2 + 4,
  derivative: (x: number) => 2*x + 2,
  L: (x: number) => Math.log((x + 1)**2 + 4),
  R: (x: number) => Math.atan((x + 1)/2) / 2
};

export const numerators = [
  { id: "pin", m: 2, b: 2 }, { id: "half", m: 1, b: 1 },
  { id: "extra", m: 2, b: 3 }, { id: "short", m: 1, b: 0 },
  { id: "unit", m: 0, b: 1 }
] as const;
export const transfer = { id: "transfer", m: 4, b: 1 } as const;
export type Numerator = { id: typeof numerators[number]["id"] | "transfer"; m: number; b: number };

function constant(n: number, prefix: boolean, unit: string) {
  if (!n) return "";
  const magnitude = Math.abs(n) === 1 && unit ? "" : Math.abs(n);
  return (n < 0 ? "−" : prefix ? "+" : "") + magnitude + unit;
}

export function separate(input: Numerator) {
  const { m, b } = input;
  if (![m,b].every(v => Number.isSafeInteger(v) && v >= 0) || !(m || b))
    throw new LayoutGap(input.id, "Choose a nonzero numerator with nonnegative integer coefficients.");
  // Comparing slopes fixes the coefficient of q′. Comparing intercepts
  // then fixes the unique constant left over, even when it is negative.
  const a = m / 2, r = b - m;
  const match = (name: string) => a === .5 ? name + "/2" : Number.isInteger(a)
    ? constant(a, false, name) : m + name + "/2";
  const xPart = constant(m,false,"x");
  const numerator = xPart + constant(b,!!m,"");
  const method = !a ? "Complete the square" : r ? (a === 1 ? "Split" : "Scale & split") :
    a === 1 ? "Exact" : "Scale";
  return {
    input, numerator, a, r, method, match: match("q′"), left: xPart + constant(m,!!m,""),
    rest: constant(r,!!m,""), result: match("L") + constant(r,!!m,"R"),
    primitive: (x: number) => a * denominator.L(x) + r * denominator.R(x)
  };
}

export type Split = ReturnType<typeof separate>;

export function predict(values: readonly [string,string]) {
  if (values.some(v => !/^[+−-]?(?:\d+\.?\d*|\.\d+)$/.test(v.trim())))
    return "Enter both coefficients as numbers.";
  const [a,r] = values.map(v => Number(v.replace("−","-")));
  const key = separate(transfer);
  return a === key.a && r === key.r ? "Both coefficients match." :
    a === key.a ? "Check the constant after you subtract the multiple of q′." :
    "Compare the coefficients of x first.";
}
