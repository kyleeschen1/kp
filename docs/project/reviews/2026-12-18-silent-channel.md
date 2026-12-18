# The silent channel

**Can you turn down just the guitar?** · First proposed lesson for the
[three promises](../strategy.md#three-promises-to-a-reader) · 18 December 2026

> The singer wants the guitar quieter. You have two tracks from the mixing
> desk. The separate voice and guitar tracks are gone.
>
> Here’s one instant of the song. The first track reads **0**. The
> second reads **5**. If we’d muted the first track before recording,
> would we have lost anything?

**Hold the two numbers absolutely still while the power to remix disappears.**
Lead the eye from a zero to two movements hidden inside it. Let the reader
point back at that zero and apply the earlier rule to *their current example*.

[The two passages](#what-the-reader-sees) ·
[Interrupt the proof](#the-part-worth-making-interactive) ·
[Timing](#timing-the-two-media) · [Review](#one-minute-review) ·
[Scope](#delivery-boundary)

This is a proposal for one opt-in lesson. The [connected notebooks trial](2026-12-18-connected-notebooks.md)
keeps its separate review.

## The promise to the learner

A first-year student who can substitute into two equations should leave able
to answer “What could I change without anyone seeing it in the result?”
Introduce the word *inverse* after they have needed one.

At this instant the voice `x` and guitar `y` are signed numbers.
Channel 1 records `p = g(2x − y)`. Its recording level `g` starts at 1.
Channel 2 records `q = x + 2y`. We want to halve the guitar's contribution
to **channel 2**, leaving the voice alone. So we need `x + y`.

Compare **alternative recordings** of the same instant. In each case only
the settings and the two readings survive. Lowering a fader during playback
would leave the original recording intact. Assume exact measurements here.
Introduce the gain letter `g` only when the level changes in C.

## What the reader sees

Two short [motion passages](../principles/motion-passage-vocabulary.md) with
the [restored fraction brackets](2026-11-26-fraction-default-restored.md).
One centered stage per passage. Each short cue sits next to the thing to
watch. Keep ordinary prose in the document flow and the next cue in sight.
The reader only needs to scroll down. No required prediction, player
controls, dragging, scroll snapping or automatic advance.

### 1 · What the zero knows

**Start with the first zero already in focus.** “Do we need this track?
Suppose we kept only the 5. Could it be all voice? Could it be all guitar?”
Both `(5, 0)` and `(0, 2½)` fit that one reading.

“Now bring back the zero. What has to balance?” With the first channel
fully on, `2x − y = 0` gives `y = 2x`. Carry a copy of that `2x` into
the `y` slot in the second channel. Let `x + 2(2x) = 5` settle to `5x = 5`.
We have `x = 1` and `y = 2`. The requested mix would read **3**.
Give that answer a moment on its own.

Now draw the two readings as a point. “Right and left belong to the first
track. Up and down belong to the second.” One unit of voice moves us
`(2, 1)`. One unit of guitar moves us `(−1, 2)`. The matrix simply keeps
those two instructions side by side. This is **recording space**.

| Cue | Symbol motion | Graph at the same instant |
| --- | --- | --- |
| **A · “Two units of guitar. Watch what doubles.”** | Carry the 2 from `y = 2` to the guitar column. Its weighted copy grows from `(−1, 2)` to `(−2, 4)`. | While the products form, the guitar arrow doubles. The voice arrow stays put. |
| **B · “See where the guitar takes us from the end of the voice arrow.”** | The weighted columns add. Focus first on `2 + (−2) = 0`, then `1 + 4 = 5`. | Slide the guitar arrow without turning until its tail meets the voice tip at `(2, 1)`. Its head lands at `(0, 5)` as the sum lands. |
| **C · “Watch the bend. Will the tip move?”** | The two horizontal terms become `2g` and `−2g`. Their sum stays zero. The outside multiplier in `g(2x − y) = 0` falls to zero. | Holding the sample fixed, the bend travels from `(2, 1)` through `(1, 1)` to `(0, 1)`. The tip never leaves `(0, 5)`. |

At C, put the cue before the motion. “We’ll make
that channel quieter and quieter, with the musicians doing exactly the same
thing.” At half level the two sideways moves are still there, one unit each.
Even the tiniest positive level makes `2x − y = 0` necessary. **Exactly at
mute**, the equation reads `0(2x − y) = 0`. The live caption *The guitar
must be twice the voice* gives way to *The guitar could still be twice
the voice*.
Keep the recorded zero visible. “The musicians are still in balance.
What vanished is our evidence for it. A muted channel would write zero
for anyone.” The inference disappears at the precise moment that both
horizontal contributions vanish.

### 2 · What the recording can no longer tell us

“Let's try a different performance.” Label the new axes **voice** and
**guitar**. This graph shows possible *inputs*. Keep the small recorded
pair in its familiar place. Never relabel a moving point as a different
quantity. Show the line `x + 2y = 5` through `(1, 2)`.

| Cue | Symbol motion | Graph at the same instant |
| --- | --- | --- |
| **D · “Add two units of voice. Take away one of guitar.”** | The pair `(1, 2)` becomes `(3, 1)`. In `q` the changes `+2` and `−2` cancel. | One dot moves along the line. The two recorded readings stay fixed. Leave a small mark at the starting point for comparison. |
| **E · “Turn down just the guitar.”** | Copy `x + 2y` into the request. Halve the guitar coefficient there to get `x + y`. Evaluate the request for both performances. | Hold both endpoints still. Put **3** by the first and **4** by the second, in that order. |

> The recording says 0 and 5 either way. The singer should get 3 in one
> case and 4 in the other. How could we know which one to send?

An inverse would have to take one recording back to two different inputs.
That is why this mixer has no inverse at mute. More subtly, **this particular
edit** is impossible to infer. Halving the entire second channel is still
easy. Both performances give `5/2`.

**Take away the cues.** Print only `p = x + 2y` and `q = 2x + 4y`. “This
recorder reads 5 and 10. Can we recover the two instruments now?” Let the
reader scroll to the answer. Both performances still fit. The second
reading just repeats the first at twice the level. Neither track is silent.

## The part worth making interactive

Imagine stopping halfway through D. You're looking at `(2, 1½)`.
You touch the stubborn **0**. The nearby words ask *“What would this
performance have registered with the channel on?”* Keep the input fixed
and use the same bracket to compare the settings.

| Keep this performance fixed | What the first channel would record |
| --- | --- |
| Muted | `0 × (4 − 1½) = 0` |
| At the original level | `1 × (4 − 1½) = 2½` |

Keep the second reading at 5. Show the gap from `(0, 5)` to `(2½, 5)`
on the original recording axes. Label this comparison *Same performance,
channel on*. Offer *Earlier performance* separately. That brings back
`(1, 2)` and its actual cancellation at full level. At D’s start, testing
the same performance gives zero either way. Say why.

This is the distinctive test. A reader can interrupt a guided proof at an
example the author never singled out, bring an earlier rule to bear on it,
and resume at the exact instant the question arose. Nothing essential lives
behind the tap. The example above is a verification case, never a canned reply.

### How a reader quotes a change

- **“This zero.”** Tap the numeral or its horizontal coordinate on the
  recording graph. Mark the same component in the equation and graph.
  Leave the 5 and any zero coefficients alone.
- **“When did we lose that clue?”** Select *evidence for it* or the bend
  in C. Show the two statements *These movements cancel* and *There are
  no sideways movements*, with the selected instant between the two
  endpoints. The phrase remains available after the movements disappear.
- **“That zero from before.”** Follow the authored link back to B's
  cancellation. Show the proposed referent before using it. If several
  objects meet, let the reader choose or cancel.
- **Return.** Escape, Back or *Resume* restores the prior cue, fraction of
  the motion, focus and any local question. Preserve that place through
  reload and reflow. Scrolling onward releases a temporary comparison without
  swallowing the gesture. Tab and Enter give the same access as touch.

“This” points here and now (deixis). “That earlier one” refers back
(anaphora). Save deliberate selections separately from the author's intended
focus. Never infer gaze. A copied link should reopen the exact evidence in
a fresh session. Keep the learner’s private question out of it. No live
assistant or language parser is needed.

## Timing the two media

Use one scroll position for narrative, mathematical state, focus and both
renderers. The **action** can be simultaneous while the **invitation to
look** passes from one thing to the next. Lead with the cue. Keep its
counterpart legible. Let the consequence take focus when it lands.

Use the [document cadence](../../../src/reader/preparation/document-passage-cadence.ts)
as the starting point for each real operation. Allow 100 CSS px to read and
280 to act on desktop and phone. The end of the exchange gives the result
its reading moment. Add no empty holds for prose or focus alone. All timing
below is provisional. `u` runs from 0 to 1 during a single action, in either
direction. Stopping the scroll stops the action.

| Operation | Directly seekable score |
| --- | --- |
| Opening | Give the rearrangement and substitution one action each. In the second action, locate `y` in `q` first, carry `2x` into its place, then let `5x = 5` take focus. |
| A and B | Start at `columns` (1/6 of the linked player). Seek through `weights` (2/6) to `distribute` (3/6) in one setup action. A's doubling spans 3/6–4/6. B's placement spans 4/6–5/6, arriving at `sum` with the tip in place. Omit `placed`, which would return the answer to a larger matrix. |
| C | `g = 1 − u`. At `u = 0, ¼, ½, ¾, 1` the bend's horizontal position is `2, 1½, 1, ½, 0`. First draw attention to the bend, at half to the opposing terms, and at mute to the rule that no longer follows. |
| D | `(x,y) = (1 + 2u, 2 − u)`. As the dot moves, pair the changes `+2u` and `−2u` in `q`. So `q = 5`, `p = 5gu`. Hold `g = 0` on the main path. Inspection tests `g = 1` at the same `u`. Save the remix `3 + u` for E. |
| E | In the first half, change the request. At halfway show `1 + 2 = 3`. At the endpoint show `3 + 1 = 4` beside it. Keep the graph still. |

Use one scale per space. A comparison at `u = 1` must fit `(5, 5)` without
a zoom. At mute avoid painting three strokes over the same vertical axis.
Keep the bend legible and give the stationary tip one owner. On a phone
stack the formula above the plot within the bracket. Keep the cue, formula
and relevant marks visible together without horizontal panning.

Avoid a stream of changing decimals.
Use exact labels at landmarks, geometric motion in between and the current
values on inspection. Never let display rounding declare mute. A fast scroll,
reverse, reload or direct link must reach the same mathematical state.
Reduced motion uses the meaningful stops. A static reading gives the
equations, before/after pairs and reasoning in order, without depending on
hue, sound or movement. Announce results at stops, never on every frame.

## One-minute review

1. Scroll once through C without touching any controls. Where did your eye
   go? If you chase labels, miss the stationary tip or think a slightly
   quieter track already threw away information, revise the choreography.
2. Stop midway through D. Point at the zero, check the same performance at
   full level, and return. Can you tell which example is yours and which one
   was there earlier? Reverse through mute. Does the reason for the zero return?
3. Close the lesson. Try the two nonzero readings on paper. Listen for a
   proposed pair of performances or the observation that one track repeats
   the other. Recognizing a feature during playback and finding it unaided
   are separate outcomes. One review cannot establish learning.

## Delivery boundary

**Artifact and host.** Adapt the closing question in
[`sensors/silent-channel`](../../../content/authoring/journeys/sensors.ts)
against the pinned [`inverse/cancellation`](../../../content/authoring/journeys/inverse.ts)
matrix and its `solve` occurrence. These share numbers but have separate
identities. Give the score its own version. Propose an opt-in
`&passage=silent-channel` on the [inverse notebook host](../../../src/fraction-notebook/entry.ts)
at `/experiments/fraction-notebook/?notebook=matrix&journey=inverse`.
That switch doesn't exist yet. Keep ordinary notebooks, the prior guide,
fraction scrolling and saved links unchanged. No additional demo page.

**Reuse and gaps.** The [linked column presentation](../../../src/experiments/matrix-column-combinations/linked-embed.ts)
already drives native KaTeX and SVG from the same player. Let the existing
[passage mapping](../../../src/reader/app/document-passage-progress.ts)
seek it in this reading. Use the [attention projector](../../../src/reader/runtime/attention-projector.ts)
and [cross-view correspondence](../../../src/tutorial/cross-view-attention.ts)
to resolve each cue, symbols, graph and context together. No second timer,
per-frame document writes or global focus store.

- The [matrix product](../../../src/math/matrix-product.ts) and its
  [column interpretation](../../../src/math/matrix-interpretations.ts) own
  the numbers at full level. Add a bounded mathematical derivation for the
  varying level and input path. The [fixed geometry](../../../src/experiments/matrix-column-combinations/column-geometry.ts)
  and [integer comparison](../../../src/math/matrix-input-comparison.ts)
  alone cannot describe those frames. Derive the geometry, expressions and
  accessible descriptions from the same state. Prepare native math endpoints
  once. Reuse supported symbol motion. Check the substitution and weighted
  column transitions in the real renderer.
- Extend a [pinned address](../../../src/fraction-notebook/journey-address.ts)
  locally with the score revision, object or relation, cue, checkpoint or
  transition endpoints, and action fraction. A midpoint quote names the
  first result component at `D, u = ½`. Distinguish two target kinds,
  B’s historical checkpoint and a counterfactual applying B’s gain to D.
  Store the origin separately from the comparison. Reuse the
  [return mechanism](../../../src/fraction-notebook/journey-return.ts).
  Resolve identities before [layout](../../../src/fraction-notebook/journey-place.ts).
  Missing targets, stale revisions and unsupported motion must give a typed
  repair gap. Never retarget a similar zero or invent a generic animation.

### Proposed work after a go-ahead

Keep this proposal as the sole plan. After approval use a separate Theseus
record for execution. Start with the argument because a plausible drawing
can hide a false inference. Test pointing against the working proof.

| Package | Outcome and dependency | Risk and check |
| --- | --- | --- |
| 1 · Check the argument | Authors can vary the sample without maintaining a second answer in the drawing. Establish the two paths before any paint. | Low. Unit checks on signs, both remixes, positive levels arbitrarily close to zero, exact mute and changed source. Check the same construction with `(2,4)` and `(4,3)` giving `(0,10)` and remixes 6 and 7. |
| 2 · Score the two passages | With 1, build C first, then connect the opening, A–B, D–E and the unaided question. A reader can follow the entire argument by scrolling alone. | High. Focused type and motion checks. Compare forward, reverse, jumps and interruption. Inspect actual symbol ownership, alignment, reading order and graph scale in one Chromium session at 1280 and 390 px widths. |
| 3 · Quote and return | With 2, let the learner point to a number and a transition, compare the current pair with the earlier rule and share the evidence. | Medium. Check keyboard, touch, midpoint arithmetic, local privacy, stale pin, reflow, reload, Back and a second clean session. Replay the existing inverse guide and check Firefox restoration. |

**Author check.** Rehearse the changed sample in package 1 through the
finished score. Record what the author had to touch. The same reasoning,
timing and references should work without hand-positioning a single arrow
or symbol. Flag any sentence whose numbers went stale.

Check and commit each package with its evidence. Permit local repairs to
math, motion, addressing, accessibility and layout needed by this example.
Use focused checks and a scoped extension to `npm run visual:journey-preview`.
One browser or heavy check at a time. Estimate 4–8 hours with substantial
uncertainty around native symbol motion. Propose a 10-hour ceiling including
a final hour for verification and handoff. Stop sooner at review or a concrete
unrecoverable gap. Report partial work and missing checks if time runs out.

**Finish at one human checkpoint.** Supply the running opt-in URL, the
[review above](#one-minute-review), measured limitations and a comparison
against the old reading. If the reading fails, revise this exemplar. Removing
the opt-in mounting branch should restore the previous experience. Keep the
score, sources and tests independently recoverable.

After acceptance, a separate proposal can try the same kind of interruption
on the sail's missing area and run the wider browser checks before any shared
promotion. Exclude a general timeline editor, new notebook format, grading,
audio synthesis, live model calls and publication.
