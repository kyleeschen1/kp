# What changes when a teacher edits the example?

December 24, 2026 · [Article proposal](../2026-12-24-prose-and-stage.md) · [Object and lesson trials](2026-12-24-math-authoring-review.md)

Open [the teacher reading](http://127.0.0.1:8217/experiments/math-layout/passage.html?edit=1#check).
Select **Try −3 with factors**, then **Apply to the article**. Look at
**Multiply** under the plots. One copy has become two factors. The other
copy is still waiting to be added. The equation, trace and two graph points
are all reading the same evaluation. Select **Change the prerequisite** and
apply again. The two factors fold back into their common square. The plots,
answer and exercise stay the same.

| Observation | Original | After changing two fields | After restoring just the skill |
| --- | --- | --- | --- |
| Source | 2, signed arithmetic and squaring | −3, signed arithmetic | −3, signed arithmetic and squaring |
| Inside → square → return | 3 → 9 → 12 | −2 → 4 → 2 | −2 → 4 → 2 |
| Middle of the working calculation | 3² + 3 | (−2)² + (−2), then (−2) × (−2) + (−2) | (−2)² + (−2) |
| If f accepts only nonnegative inputs | Defined | Undefined at the outer call | Still undefined |
| New independent input | 3 | −2 | −2 |
| Duration of playing the numerical check | 6.45 s | 8.85 s | 6.45 s |

## What the example cost

The author changes **input** and **assumes** in the
[checked source](../../../src/experiments/math-layout/passage/source.ts).
The two examples are also linked as ordinary HTML at
[2](http://127.0.0.1:8217/experiments/math-layout/passage.html#check)
and [−3](http://127.0.0.1:8217/experiments/math-layout/signed.html#check).
They use the same template and can be read without JavaScript. Editing,
custom links to other values, in-place feedback and playback require the
enhancement. Print uses the current reading. Neither a student response nor a
grading key is written into the shared address.

**During the edit** there were zero changes to code, timing, styles or
placement. The source has ten integer inputs, two choices about squaring and
one necessary background in signed arithmetic. A rejected proposal leaves the
previous reading intact. Replacing the input regenerates the introduction,
worked check, number roles, plots, trace values, domain comparison, links and
next question. The uninterrupted program text keeps a selection. The exercise
asks for the inner value and the outer result on the next input, wrapping to
−4 after 5. Its responses distinguish an incorrect inner input from an
incorrect outer result. Matching the reversed result is a hint, never a
diagnosis of what the student believed.

**To make this edit possible** required new authored material. The
[existing substitution](../../../src/experiments/math-layout/course/composition.ts)
still defines the functions. The [numerical movement](../../../src/experiments/math-layout/passage/value-motion.ts)
needed named states for evaluating the inside, copying the signed operand,
optionally exposing two factors and reducing the arithmetic. It uses the
existing 2.4 s distribution and 1.35 s change intervals. The extra multiplication
gets one distribution interval inside the square operation. The same time
on the surrounding four-stop code trace need not mean the same internal step.
A switch during an unshared substep reopens the last shared written state.
The source does not encode a new function, problem family or arbitrary animation.

The [static check](../../../tests/math-layout-transfer-source.test.ts)
tests twenty readings and all 3,001 slider positions per reading. It checks
distinct-role ink bounds, identities and replay. A development probe caught an
early appearance of the enclosing pair. A signed copy now waits for the height
of the entire group. These bounds say little about the readability of a
quickly changing expression. The [browser examples](../../../tests/math-layout-transfer-source.browser.spec.ts)
cover editing, rejection, movement, feedback, revision changes, responsive
layout, reversal, print, reduced motion and the signed page without scripts.
Run `npm run test:math-layout` and
`npm run visual:math-layout -- --grep 'edit the input and prerequisite|signed paper and live'`.

## What can transfer?

The [subject map](2026-12-23-math-layout-lab.md#applied-mathematics-and-other-entrances)
suggests a useful test. Keep a named quantity, change one assumption, ask for a
prediction, and compare the new reading to the old one. What must the author
supply before we can trust a result?

| Setting | Reusable operation | Evidence the subject still owes |
| --- | --- | --- |
| Mechanics | Vary prerequisites separately from the assessed goal. [Try the same release](http://127.0.0.1:8217/experiments/math-layout/course.html?view=teaching). | Equations of motion, signs, units, the applicable regime and an independently checkable prediction. The current optional vector step is one component along a track. |
| Economics | Hold graph scales fixed and explain a changed curve or point. [Try a cost increase](http://127.0.0.1:8217/experiments/math-layout/course.html?view=shock). | Demand, cost, conduct, equilibrium selection and what identifies the result. An extra market name cannot supply missing assumptions. |
| Statistics and data science | Keep the same observation, follow it through a formula, a plot and code, then ask for an estimate. | Sampling model, estimator, covariance assumptions, units and an independent numerical result. |
| Chemistry, biology, ecology and epidemiology | Contrast a value with its rate or compare a state with a flow. | A justified domain model, admissible states, conservation constraints, parameters and their interpretation. Symbolic resemblance alone is insufficient. |
| Finance and engineering | Give a quantity several readings, compare units, or hold a time axis fixed. | Cash-flow dates and conventions or physical boundary conditions, validity limits and subject-specific checks. |
| Algorithms, data structures and tools | Keep a statement selectable and trace its effects. [Try a heap](http://127.0.0.1:8217/experiments/math-layout/course.html?view=code&case=heap). | Actual semantics of the operation, legal states and versioned behavior. A tree picture does not implement an interpreter, a DataFrame or Git. |
| Mathematical proof and new notation | Follow a bound argument, expand a definition and compare a nearby non-example. | Explicit domains, hypotheses, binding and a valid proof of each implication. Equality at a single input has limited force. |

The working examples support a small local teaching vocabulary. Choosing an
appropriate level for an individual and improving learning remain open questions.
