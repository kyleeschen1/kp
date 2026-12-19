# The running watch

## Why is my average speed falling when I’m speeding up?

**First review · 19 December 2026.** Keep the colors, smooth motion and
graph-to-symbol transitions. Several texts compete for attention.
[Read the salience proposal](2026-12-19-guiding-attention.md).

[Open the lesson](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch) · [Review links and authoring notes](#try-the-running-watch) · [The reading](#the-reading)
See also [the arithmetic](#check-the-watch), [pointing and return](#point-to-the-minus-sign)
and [delivery](#delivery).

> You’ve picked up speed. You’re even running faster than the average on
> your watch. Why is that average still going down?

| Time into the run | Speed now | Average over the last minute |
| --- | ---: | ---: |
| 60 s | 3.00 m/s | 3.33 m/s |
| 65 s | 3.19 m/s | 3.19 m/s |
| 70 s | **3.44 m/s ↑** | **3.11 m/s ↓** |

These are three frames of the same two readouts. Only the current frame
appears on the watch. This is a simulated run with a continuous speed trace
and an exact trailing average. No familiarity with running equipment is needed.

**The first payoff should come before the first integral.** At second 70,
you are running at 3.44 m/s. A minute ago, you were running at 4.11 m/s.
The next second replaces a faster second that just fell outside the watch’s
memory. A student should be able to show a friend where to look on the graph.

The deeper question is why two *heights* tell us how an entire moving
*area* changes. Let a student see where the minus sign comes from, point
back through it to a departing piece of distance and answer a new question
with the same run.

The [three reader promises](../strategy.md#three-promises-to-a-reader) guide
this choice. The [mixer proposal](2026-12-18-silent-channel.md) stays available
for linear algebra. The watch makes the practical question easier to judge
and brings synchronized notation and geometry into the explanation early.
The [connected notebooks trial](2026-12-18-connected-notebooks.md) retains
its own open review.

## Try the running watch

**[Start the lesson](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch)** and scroll normally. The first time through, leave the controls alone. Try to answer the opening question before the first integral appears. Everything runs locally. To reopen the review server from this checkout, run `npm run dev:client -- --host 127.0.0.1 --port 8196 --strictPort`.

| Place to enter | What to try |
| --- | --- |
| [Two seconds on opposite edges](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=out&p=1) | The two strips have the same width. Point to the one that covers more distance and say why that matters. |
| [The middle cancels](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=cancel&p=0.5) | Reverse the scroll until the two copies of C go back into their own totals. Then follow the minus sign forward. |
| [An area gives back a speed](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=level&p=0.25) | Follow the strip as it levels. Can you see why its width belongs under the fraction bar? |
| [The limit](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=limit&p=0.5) | Match the height above to the slope below. See when the second point and the finite calculation disappear. |
| [Second 72](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=turn&p=0.4) | Choose the outer minus or **Why subtract?** and follow **Where did this come from?** Then switch between **Earlier example** and **Use this instant**. Move the slider left. **Resume**, Escape or Back returns to 72. The minus inside the parentheses answers **Which time?** |
| [The teacher’s question](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=teacher) | Ask which way the average moves and which two times support the prediction. Scroll to reveal the answer. |
| [Read as text](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&mode=text) | Use the same run, equations and prediction with the motion player unloaded. The answer is folded. |

**What the author actually changed.** The second watch takes two values in the [score](../../../src/tutorial/running-watch/score.ts), `transfer.width` and `transfer.question`. With the same 70 s frame, changing the fixed duration from 60 to 30 moves the start from 10 to 40, changes the lower argument and reverses the sign. The calculation, graph, text answer, comparison and return use that choice. There is one speed curve and one drawing of a moving window.

The first variation still required engineering. Three cues set up the unassisted question, show the interval changing and explain the answer. The neutral state suppresses the trend while the boundary moves. The derivative notation uses the selected duration. The model accepts just the two reviewed durations. Arbitrary windows, changing the underlying run and automatic writing of new explanations remain open. If a source or score changes, advance its revision so old evidence fails visibly.

**How it holds together.** [The run](../../../src/tutorial/ftc-running-watch.ts) owns the arithmetic. [The opt-in host](../../../src/bootstrap.ts) mounts [one document](../../../src/tutorial/running-watch/entry.ts) before the studio loads. The original [July tutorial](http://127.0.0.1:8196/?view=ftc-tutorial) keeps its own player. The same [passage position](../../../src/tutorial/running-watch/passage.ts) drives measured native KaTeX motion and SVG geometry. [Evidence links](../../../src/tutorial/running-watch/evidence.ts) address an occurrence, the change and its origin separately from the view being inspected. The test uses a fresh session and excludes private text. A link names local content and requires a running host.

**Review boundary.** The reading is ready for judgment. The strongest test is whether someone can use the second watch to explain an unfamiliar change with no prompt about the left edge. Passing geometry and return checks cannot tell us that. Keep this one exemplar reversible at the opt-in branch in `src/bootstrap.ts`. Preserve its math and score if the choreography needs another pass.

## The reading

Write for someone who knows speed, averages and the idea of slope. Give
them the meaning of each new symbol just before it earns its place.
Aim for a few minutes on a first pass. The reader controls time by scrolling.
All the reasoning is on that path. Inspection is optional.

### First bracket · Which second are you replacing?

1. **Follow the numbers.** Start with the question and the two readouts
   already visible. Scroll the run from 60 to 70 seconds. At 65 the speeds
   match. Let the current speed pass the average while the average keeps
   falling. Hold the question at **70 s**.
2. **Find the minute.** Draw the runner’s speed against time. “At a steady
   three metres per second, two seconds would give us six metres.” Show
   width times height in a small worked rectangle, then the distance under
   the actual curve. Bracket seconds 10 to 70. This area is the distance
   covered in the last minute. Divide by the fixed 60 seconds for the average.
3. **Look left.** Advance a short distance from the saved frame. First lead
   the eye to the new strip on the right. Then ask “Which second just
   stopped counting?” Follow the left edge. Keep the overlap still and
   legible. The outgoing strip is taller. The watch can lose distance
   from its calculation while the runner keeps moving forward.
4. **Give the subtraction a history.** Compare the original window with
   one shifted ahead by `h` seconds. Call the change in distance `ΔD`.
   Label the shared distance `C`. Keep the words *in* and *out* attached
   to the entering and departing distances. Move copies of these labels
   from their regions into the expression for *new distance minus old*. Each
   row below is a successive state of the same line.

   $$
   \begin{aligned}
   \Delta D &= (C + \text{in}) - (\text{out} + C) \\
            &= C + \text{in} - \text{out} - C \\
            &= \text{in} - \text{out}.
   \end{aligned}
   $$

   The subtraction acts on **both** pieces of the old window. The two
   copies of `C` cancel as the common area recedes into context. Keep
   the minus attached to the old contribution. The runner has covered
   positive distance on both strips. On a reverse scroll, put each label
   back on the piece of the run it came from.
5. **Spring the puzzle.** Keep 70 s as the starting point. Compare the
   watch ten seconds later. Both readings of the *average* are exactly
   equal. Place the two ten-second strips beside each other on the same
   scales. One is the mirror of the other. Now shorten the comparison
   to five seconds. The outgoing strip wins. “How short a comparison do
   we need to know what the watch is doing *right now*?”

### Second bracket · How does an area give back a speed?

Stay with the same runner at the same instant. Set aside the leaving strip
for a moment. Keep its place marked. Follow the entering strip. For this
close look call the starting time `x`. Start at `x = 70` and `h = 5`.

| Cue in the reading | What the eye follows | What the notation does |
| --- | --- | --- |
| “How far have you run since the start?” | The area up to the current time. | Name it `F(x)`. In `F(x) = ∫₀ˣ v(s) ds` the moving endpoint is `x`. The letter `s` ranges over times already counted. |
| “Which part is new?” | Only the strip between `x` and `x+h`. | Compare `F(x+h)` with `F(x)`. Their shared history cancels. The strip takes the name `ΔF`. |
| “How fast would a steady runner have to go to cover that distance?” | Level the strip into a rectangle of the **same area** and width. Keep the original curve as a reference. | The width label `h` takes its place below the fraction bar. The height is `ΔF/h`, an average speed. |
| “Now bring the two times closer.” | The lowest and highest speeds on the interval trap the rectangle’s height between them. | Carry the numerator into `[F(x+h)−F(x)]/h`. Keep every finite value labelled as an average. |
| “What must that height approach?” | In the distance graph the matching secant becomes a tangent. Return attention to the speed at the original edge. | The limit arrives before the derivative identity. Preserve the same endpoint `x` in `v(x)`. |

$$
\lim_{h\to 0}\frac{F(x+h)-F(x)}{h}=v(x)
\qquad\Longleftrightarrow\qquad F'(x)=v(x).
$$

Give the reason a sentence of its own. With continuous speed, every speed
on a sufficiently short interval is close to the speed at its edge.
Their average must be close too. Looking just behind the edge works as
well. The signed change and signed width both reverse. We never divide by zero.

**Name the theorem here.** Accumulating a continuous function and then
taking the rate of that accumulation recovers the function. Briefly connect
the other direction. Any two functions with that derivative differ by a
constant, which disappears on subtracting endpoints. For any antiderivative
`G` of `v`, the distance covered between times `a < b` is `G(b) − G(a)`.
The same reasoning works for a rate that changes sign, with area below the
axis subtracted. Keep the first direction at the centre of the reading.

### Third bracket · Bring back the minute

Return to the **same 70-second frame**, with the original question still
visible. “We just found the rate at one moving edge. Our watch has two.”
Let `D` be the distance in the last minute. Use the right edge first,
then the left edge. Each endpoint advances by one second per second.

$$
\begin{aligned}
D(t)&=\int_{t-60}^{t}v(s)\,ds \\
    &=F(t)-F(t-60) \\
D'(t)&=v(t)-v(t-60).
\end{aligned}
$$

Carry the upper bound into the first evaluation and the lower bound into
the second. Preserve the outer subtraction as the two derivatives resolve.
Let the heights at 70 and 10 seconds answer the question. The window is
currently gaining distance at 3.44 m/s and losing it at 4.11 m/s. The
average has the same direction of change because its divisor stays fixed.

**Let the reader predict the turn.** “What would you look for if you
wanted to catch the instant the average stops falling?” Scroll from 70
through 75 to 80 seconds. The edge heights meet at 75. The arriving height
then overtakes the departing height. That change of sign establishes the
minimum. The average returns to its earlier value at 80.

### A teacher’s second question

> Another watch uses just the last thirty seconds of this same run.
> At second 70, which way is its average moving? Point to the evidence.

Remove the arrows and emphasis. Allow a guess without requiring input.
On the next scroll, keep the runner, clock, axes and right edge fixed.
Move the left boundary from second 10 to second 40. This time 3.44 m/s
enters and 2.78 m/s leaves. The thirty-second average rises.

Compare two fixed settings. While the illustration changes the window,
withhold the trend indicator. A watch whose averaging duration changes
*during* the run would require a different derivative. Give the teacher
a direct link to the unassisted question, before its answer.

## Point to the minus sign

This is the signature interaction to demonstrate after the uninterrupted
reading. The learner should be able to say “I lost you **here**.”

1. Select the subtraction **between** the two speeds. Mark the exact
   corresponding edge, outgoing strip and earlier removal of the old
   distance. Selecting the minus *inside* `t−60` instead explains how to
   locate the earlier time. Keep these two meanings separate.
2. In the same bracket, offer *Where did this come from?* Show the finite
   comparison that produced the sign. Label the finite interval explicitly
   and let the reader inspect the return to the limiting rate. The same
   correspondence works in the other direction from the departing edge.
3. **Distinguish “then” from “here.”** At second 72, *Earlier example*
   recovers the original comparison at 70. *Use this instant* evaluates
   the finite comparison at 72. The entering and departing speeds are now
   3.56 and 3.96 m/s. Compute them from the selected frame. They are a
   check on the example, never a preset answer.
4. *Resume*, Escape or Back restores the originating cue, focus, question,
   window and exact progress. Reopening a copied evidence link in a clean
   session reconstructs the selected instant. Keep any private writing out
   of the link. No account, free-text parser or model call is required.

Use the same addressing for the shared middle, entering and leaving regions,
the interval width, the average-height quotient, the limiting transition
and the two time bounds. Let a learner select a change as well as a thing.
A keyboard-accessible plain-language phrase beside the formula gives a
larger target on touch devices. Offer a choice when several targets coincide.
Author-directed emphasis is separate from a learner’s explicit selection.

## Check the watch

Use one illustrative run throughout. All times are seconds and all speeds
are metres per second. The model stays behind the presentation. It is
available to teachers who want to check the example.

$$
v(s)=\frac{11}{4}+\frac{(s-45)^2}{900},
\qquad 0\le s\le90.
$$

For a fixed width `W` of 60 or 30 seconds define

$$
D_W(t)=\int_{t-W}^t v(s)\,ds,
\qquad M_W(t)=D_W(t)/W.
$$

An independent check on the rendered totals and trends is

$$
M_W(t)=\frac{11}{4}+\frac{(t-45-W/2)^2+W^2/12}{900},
\qquad M'_W(t)=\frac{v(t)-v(t-W)}{W}.
$$

| Checkpoint | Entering speed | Departing speed | Mean speed | Trend |
| --- | ---: | ---: | ---: | --- |
| 60 s window at 65 | 3.19 | 4.53 | 3.19 | falling even when current equals mean |
| 60 s window at 70 | 3.44 | 4.11 | 3.11 | falling |
| 60 s window at 75 | 3.75 | 3.75 | 3.08 | minimum |
| 60 s window at 80 | 4.11 | 3.44 | 3.11 | rising |
| 30 s window at 70 | 3.44 | 2.78 | 2.94 | rising |

At 70 s, `D′₆₀ = −2/3 m/s` and `M′₆₀ = −1/90 m/s²`.
The other watch has `M′₃₀ = 1/45 m/s²`. Round only for display.
For the ten-second puzzle, the mean speed is exactly `28/9` at both ends.
The distance change per second over the next `h` seconds is
`[D₆₀(70+h) − D₆₀(70)] / h = −2/3 + h/15` for `0 < h ≤ 10`.
At ten, five and one second this gives `0`, `−1/3` and `−3/5 m/s`.
The limiting rate is a separate mathematical statement.

For the equal-area motion, at each fixed positive width interpolate the
strip height from `v(s)` to its interval mean using one common fraction
over the whole strip. Every intermediate profile encloses the same area
by linearity. Keep the runner’s actual speed trace in place. Only the
comparison material changes shape. A decreasing width is a subsequent
action. Never imply that shrinking a strip conserves its area.

## Delivery

### Which parts move together

Use the [restored fraction brackets](2026-11-26-fraction-default-restored.md)
and [reading defaults](../principles/document-theater-reading.md). Start
with the cue already visible. The reader can pause indefinitely or reverse.
Keep the upcoming text in view. No autoplay, required clicks, snapping or
second scroll container. Use the existing [passage cadence](../../../src/reader/preparation/document-passage-cadence.ts)
for actual operations, initially 100 CSS px for reading and 280 for the
action on desktop and phone. Plain prose and attention changes alone add
no artificial travel.

The same scroll fraction drives all participating views. Each row gives
a sequence of actions. Each action asks the reader to follow one thing.

| Passage | Position in the mathematics | Attention and synchronization |
| --- | --- | --- |
| Watch | `t = 60 → 70`, `W = 60` | The current speed leads. At 65 let the reader notice the crossover. By 70 the question belongs to the falling average. |
| Moving minute | Anchor `t = 70`. Preview the first second, then compare `h = 10 → 5`. | Let the entering region claim attention before handing it left. Match removal of the common terms to the shared strip. Keep the simulation time distinct from the comparison width. |
| One edge | `x = 70`. Level the five-second strip. Then narrow `h = 5 → 1 → 0⁺`. | Keep width and denominator aligned. At each positive width the rectangle height, difference quotient and secant slope agree. The last step identifies the limit with the tangent and the speed at the edge. |
| Return | Restore `t = 70`. Unfold the two endpoint evaluations. Advance `70 → 75 → 80`. | Transfer emphasis from the old edge to its minus sign. Give the two heights priority before letting the trend reverse. |
| Transfer | Revisit `t = 70` for the fixed 30-second watch. | Keep “now” still. Shift the start of the interval. Withdraw instructional highlights for the prediction. |

Keep the first graph compact. Bring in the accumulation graph only when the
reader needs the secant. Use axis labels, patterns and position alongside
color. On a phone stack only the currently needed views. If a strip gets
too narrow to read, use a clearly marked local enlargement with a persistent
link to its source interval. Never fake a minimum mathematical width.
Reduced motion uses the same meaningful stops. Provide a static text and
equation path, keyboard and touch parity, and announcements at checkpoints.

### Authority and preservation

- **Artifact.** One versioned running-watch score with an
  illustrative speed model, questions and correspondence IDs. Keep the
  mathematical source independent of the reading. Use the existing
  [FTC address](../../../src/bootstrap.ts) with an opt-in
  `/?view=ftc-tutorial&lesson=running-watch`.
  Preserve the original tutorial, editor launcher, notebooks and older links.
- **What exists.** The [July prototype](2026-07-18-reviewable-ftc-tutorial-loop-closeout.md)
  has a [semantic tutorial](../../../src/tutorial/ftc-tutorial-module.ts),
  [strip bounds](../../../src/tutorial/ftc-finite-strip.ts) and
  [difference quotient](../../../src/tutorial/ftc-difference-quotient.ts).
  Its [current player](../../../src/tutorial/ftc-runtime.ts) uses three
  bounded functions on `[0,3]`. The [surface](../../../src/tutorial/ftc-surface.ts)
  renders successive formulas. The [accumulation reference](2026-11-27-polynomial-accumulation.md)
  already connects total and slope. Neither proves this moving-window
  derivation or its symbol motion.
- **What to add.** Extend the existing FTC calculations with the runner’s
  curve, its true range including the interior minimum, and two endpoint
  roles. Preserve the existing three cases and their domains. Compute from
  the source, never sampled pixels. Derive each frame from the
  [document playhead](../../../src/reader/app/document-passage-progress.ts).
  Use the existing SVG graph tools, [cross-view attention](../../../src/tutorial/cross-view-attention.ts)
  and [native KaTeX compositor](../../../src/reader/app/chrome-free-canonical-equation-session.ts).
  First demonstrate one actual cancellation, one fraction and one bound
  transfer with continuous ownership. A registered law alone cannot establish
  rendered support. Provide a located, typed repair gap for unsupported work.
  No whole-equation crossfade or lesson-specific animation engine.
- **Return.** Key evidence by score and source revision, occurrence,
  semantic target, cue, transition endpoints and normalized progress. Recover
  the parameters from the score. Keep the inspection origin distinct from
  its destination. Reject inconsistent or stale references. Reuse existing
  place and history handling where compatible, without depending on a matrix
  notebook address. Avoid document rewrites while scrolling.

### Approved scope

One interactive round through the first review. Execution belongs to
`run-contract.kp.running-watch-ftc-20261218`. Preserve the existing connected
notebooks contract and its unreviewed interaction. Keep this as the only
human-readable plan.

| Package | Deliverable and reason for its place | Risk and verification |
| --- | --- | --- |
| 1 · Establish the run | Check the watch readings, both window widths, finite strip arithmetic and limits. Teachers need a trustworthy problem before we draw it. | Low. Focused tests for units, interior extrema, symmetry, exact signs near 75, domain and zero-width guards. |
| 2 · Make subtraction visible | With 1, get the first bracket and the return’s minus sign moving on the real host. Resolve the hardest symbol and graph correspondence early. | High. One focused Chromium check in both directions. Inspect native endpoints, shared-area ownership, interruption and direct seek. |
| 3 · Earn the theorem | With 2, finish the equal-area transformation, bounds, quotient, secant, tangent and return. The whole argument now reads by scrolling alone. | High. Check area during leveling, positive widths, continuity reasoning, finite versus limit states and an accessible static reading. |
| 4 · Let a reader point back | With 3, add the two kinds of subtraction, a mid-motion comparison, exact return and the 30-second teacher question. | Medium. Exercise touch and keyboard, reload after reflow, a fresh link, stale evidence, focus restoration and the changed answer. |
| 5 · Prepare one review | With 4, give the teacher and learner the same live lesson. Report which edits stayed in the score and where engineering was needed. | Standard integration. Focused types, FTC and reader tests, one `npm run visual:running-watch` check at 1280 and 390 px, a Firefox return check and preservation of the original tutorial. |

A changed window should require only the selected duration and a reviewed
question. The calculation, graphical marks, sign, timing and evidence links
must follow without a second drawing or separate animation code. Count the
edits needed for this variation and report any remaining hand adjustments.

Use recoverable commits with evidence at package boundaries. Permit repairs
needed for this lesson in the existing mathematics, reader, compositor,
addressing and accessibility owners. Keep one heavy check or browser at a
time. Report the visible result and remaining risk at each stage.
Allow roughly 5–10 hours, with substantial uncertainty around real symbol
motion. Propose a ceiling of 12 active hours including the last 90 minutes
for verification and handoff. Finish sooner when ready. If a gap requires
a broader platform change or the ceiling is reached, report exactly what
remains and preserve the working portion.

The smallest rollback is the opt-in host branch. Keep its score and new
math independently recoverable. Exclude a new editor, general-purpose
timeline, catalogue migration, live AI, telemetry, publication and broad
renderer promotion.

## First review

Deliver one working URL with links to the opening, subtraction, limit and
unassisted question. Review these before expanding the work.

1. **Student.** Scroll once. Can you point to the part of the graph that
   explains why the average is falling before anyone names the theorem?
2. **Reader.** Reverse the cancellation, then select the outer minus at
   second 72. Can you tell what disappeared, visit second 70 and come back
   to 72 with your question intact?
3. **Teacher.** Stop at the 30-second question. Can a student predict the
   new direction and identify the two times that justify it? Can you reuse
   this question without the preceding answer showing?

If the eye has to chase the explanation, revise this exemplar first.
Visual acceptance and evidence of learning are separate judgments.

**After review, separately scoped.** Try the chain rule next. Reuse the
same accumulation with an endpoint `x²` and show where the factor `2x`
comes from. Then explore `e` through the time to grow from 1 to a target
size, the area under `1/u` and the one-unit tangent intercept of `eˣ`.
The product rule and mixer remain further candidates. No sequel starts
under this proposal.
