import type { Expression, Part } from "../reading-cards/formula.ts";

export class AlgebraGap extends Error {
  readonly status = "repair-required";
  readonly code: "invalid-score" | "invalid-position" | "missing-target" | "unsupported-motion";
  constructor(code: AlgebraGap["code"], message: string) {
    super(message);
    this.code = code;
  }
}

const base: Part = ["base", "2"], x: Part = ["unknown", "x"], eq: Part = ["equals", "="];
const plus: Expression = [["plus", "+"], ["three", "3"]];
const nineteen: Part = ["total", "19"], sixteen: Part = ["remainder", "16"];
const eight: Part = ["eight", "8"], four: Part = ["four", "4"];
const times: Part = ["times", "\\cdot"];
const power = (...exponent: Part[]): Expression => [base, "^{", ...exponent, "}"];
const factor = [base, x], raised = power(x);

function subtract(lhs: Expression): Expression {
  return [...lhs, ...plus, ["minus-left", "-"], ["take-left", "3"], eq,
    nineteen, ["minus-right", "-"], ["take-right", "3"]];
}

function divide(lhs: Expression): Expression {
  return ["\\dfrac{", ...lhs, "}{", ["divisor-left", "2"], "}", eq,
    "\\dfrac{", sixteen, "}{", ["divisor-right", "2"], "}"];
}

// A multiplication sign belongs to the factor it introduces. Keep a whole
// factor together even if its notation has multiple atoms or a script.
export function productLine(lhs: Expression, factors: readonly Expression[]) {
  const order = new Map<string, number>();
  if (factors.length < 2) throw new AlgebraGap("invalid-score", "A product needs at least two factors.");
  const parts = factors.flatMap((factor, i) => {
    const head = factor.find(part => typeof part !== "string");
    if (!head) throw new AlgebraGap("invalid-score", "A factor needs identifiable ink.");
    const group: Expression = i ? [["times-" + head[0], "\\cdot"], ...factor] : factor;
    for (const part of group) if (typeof part !== "string") {
      if (order.has(part[0])) throw new AlgebraGap("invalid-score", "Each factor needs distinct occurrences.");
      order.set(part[0], i);
    }
    return group;
  });
  return { parts: [...lhs, eq, ...parts], factors: { order, count: factors.length } };
}

// The same parts spell the equation and its nested readings. The operator
// includes its base, and the complete expression also takes an argument.
const operator: Expression = [["log", "\\log"], "_{", base, "}"];
const logarithm: Expression = [...operator, sixteen];
export const logarithmParts = { base: [base], operator, expression: logarithm } as const;

const lines = {
  factor: [...factor, ...plus, eq, nineteen],
  subtract: subtract(factor),
  twice: [...factor, eq, sixteen],
  divide: divide(factor),
  eight: [x, eq, eight],
  checkEight: [base, times, eight, ...plus, eq, nineteen],
  power: [...raised, ...plus, eq, nineteen],
  take: subtract(raised),
  sixteen: [...raised, eq, sixteen],
  halve: divide(raised),
  smaller: [...power(x, ["minus-one", "-"], ["one", "1"]), eq, eight],
  count: productLine(raised, ["first", "second", "third", "fourth"].map(id => [[id, "2"]])),
  match: [...raised, eq, ["first", "2"], "^{", four, "}"],
  log: [x, eq, ...logarithm],
  answer: [x, eq, ...logarithm, ["value", "="], four],
  checkFour: [...power(four), ...plus, eq, nineteen],
  predict: [["new-base", "3"], "^{", x, "}", ["new-plus", "+"], ["five", "5"], ["new-equals", "="], ["new-total", "32"]],
  equal: [["left", "19"], eq, nineteen],
  both: [["left", "19"], ["minus-left", "-"], ["take-left", "3"], eq, nineteen,
    ["minus-right", "-"], ["take-right", "3"]],
  balanced: [["remaining", "16"], eq, sixteen],
  undo: [["remaining", "16"], ["add-left", "+"], ["undo-left", "3"], eq, sixteen,
    ["add-right", "+"], ["undo-right", "3"]]
} as const satisfies Record<string, Expression | ReturnType<typeof productLine>>;

export type Line = keyof typeof lines;
export function partsOf(line: Line): Expression {
  const expression = lines[line];
  return "parts" in expression ? expression.parts : expression;
}

export function factorsOf(line: Line) {
  const expression = lines[line];
  return "factors" in expression ? expression.factors : undefined;
}

export function latex(line: Line) {
  return partsOf(line).map(part => typeof part === "string" ? part : part[1]).join("");
}

type Action = "balance" | "cancel-sum" | "cancel-factor" | "evaluate-both"
  | "reduce" | "check" | "reset" | "raise" | "expand" | "read-log" | "evaluate" | "new-problem";
export const sections = {
  compare: { title: "Two kinds of equations", reference: "factor",
    before: "x is a factor", after: "x is an exponent" },
  exponent: { title: "Exponential equations" },
  practice: { title: "Your turn" }
} as const;

export type Cue = {
  section?: keyof typeof sections;
  id: string; copy: string; line: Line; action?: Action; claim?: readonly [string, string];
};
export type LessonCue = Cue & { label: string; preview?: string };
export const opening = "Linear equations";

const same = (id: string, line: "subtract" | "take", before: string): LessonCue => ({
  id, label: "Subtract 3", preview: "Undo the addition", line, action: "balance", copy: before + "both sides of the equation.", claim: [before, " of the equation."]
});

// A pause reads the last endpoint. "reset" and "raise" explicitly change
// the problem, and a check substitutes the proposed value in the original.
export const lesson: readonly LessonCue[] = [
  { id: "factor", label: "Isolate x", line: "factor", copy: "Our goal is to isolate x. That means getting x alone on one side of the equation. Here we doubled x, then added 3. We’ll undo those steps in reverse order." },
  same("subtract", "subtract", "The last step was adding 3. To undo it and keep the two sides equal, subtract 3 from "),
  { id: "twice", label: "Cancel the threes", action: "cancel-sum", line: "twice", copy: "On the left, adding 3 and subtracting 3 cancel each other. On the right, 19 minus 3 leaves 16." },
  { id: "divide", label: "Divide by 2", preview: "Undo the doubling", action: "balance", line: "divide", copy: "Now twice our number is 16. To undo the doubling, divide each side by 2." },
  { id: "eight", label: "Simplify the quotients", preview: "Simplify", action: "cancel-factor", line: "eight", copy: "Half of twice our number is the number itself. Half of 16 is 8. We’ve isolated x." },
  { id: "check-eight", label: "Check the solution", action: "check", line: "checkEight", copy: "Check 8 in the original equation. Twice 8 is 16, and adding 3 gives 19." },
  { id: "original", label: "Locate x", action: "reset", line: "factor", copy: "Here’s the equation we just solved. Notice where x sits. Next to the 2, it tells us what to double." },
  { id: "raise", label: "Move x into the exponent", preview: "Compare the equations", section: "compare", action: "raise", line: "power", copy: "In the first equation, x is a factor. In the second, x is an exponent." },
  { id: "power", label: "Read the power", section: "exponent", line: "power", copy: "Now x is the exponent. For example, if x is 3, we multiply three twos together. We still want to get x alone." },
  same("take", "take", "The last operation is still adding 3. Just as before, subtract 3 from "),
  { id: "sixteen", label: "Cancel the threes", action: "cancel-sum", line: "sixteen", copy: "The threes cancel on the left, and 19 minus 3 is 16. Which power of 2 gives 16?" },
  { id: "halve", label: "Try dividing by 2", preview: "Try the earlier method", action: "balance", line: "halve", copy: "Last time, we divided by 2. We can still divide both sides by 2. Let’s see what that does." },
  { id: "smaller", label: "Reduce the power", preview: "See what changed", action: "reduce", line: "smaller", copy: "Dividing by 2 removes one factor of 2. The exponent drops by one, but x is still up there." },
  { id: "restore", label: "Undo the division", preview: "Go back a step", action: "reset", line: "sixteen", copy: "Go back one step to the power we wanted. We need to find the exponent itself." },
  { id: "count", label: "Write a product of twos", preview: "Rewrite the number", action: "expand", line: "count", copy: "Write 16 as a product of twos. Two times two is four. Double that to get eight, then double once more to get sixteen." },
  { id: "match", label: "Match the exponents", preview: "Find the exponent", action: "reduce", line: "match", copy: "Count the twos. There are four, so 16 is 2 to the fourth power. The missing exponent is 4." },
  { id: "name", label: "Ask for the exponent", action: "reset", line: "sixteen", copy: "We found the exponent by counting. There’s a way to ask for it directly, even when the answer isn’t a whole number." },
  { id: "log", label: "Read the logarithm", preview: "Name the operation", action: "read-log", line: "log", copy: "Read this as “x is the logarithm of 16 to base 2.” The little 2 tells us the base. The logarithm tells us what power of that base gives 16." },
  { id: "answer", label: "Evaluate", action: "evaluate", line: "answer", copy: "We already know that power. The logarithm of 16 to base 2 is 4." },
  { id: "check-four", label: "Check the solution", action: "check", line: "checkFour", copy: "Put 4 back in the exponent. Two to the fourth power is 16. Add 3 and we get 19, just as required." },
  { id: "predict", label: "Try a new equation", section: "practice", action: "new-problem", line: "predict", copy: "What would you do first? Then how would you get x alone?" }
];

export const balance: readonly Cue[] = [
  { id: "equal", line: "equal", copy: "The equals sign says the two expressions have the same value. In our problem, each side is worth 19. Imagine writing that value on both sides." },
  { id: "both", line: "both", action: "balance", copy: "If we took 3 from just one side, we’d be claiming that 16 equals 19. Take 3 from each side instead." },
  { id: "balanced", line: "balanced", action: "evaluate-both", copy: "Both sides are now worth 16. They’re still equal. Could this step have changed which number works for x?" },
  { id: "undo", line: "undo", action: "balance", copy: "We can run the step backward. Add 3 to each side." },
  { id: "return", line: "equal", action: "evaluate-both", copy: "We’re back at 19 on both sides. Any solution that worked before still works afterward, and any solution afterward works when we go back." }
];
