# Carry the equation over the sentence

December 24, 2026 · [Lifted crossing](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=lift) · [Earlier rail](http://127.0.0.1:8217/experiments/math-layout/passage.html) · [Original reading review](2026-12-24-reading-review.md)

The author asked to implement the foreground crossing discussed after the
first reading review. The question is whether the reader can follow the
same input into two places as its explanation passes behind it, and then
read the complete sentence again. Keep the written page in place.

Use the local **One input, two places** article, the retained KP Equation SVG
and its three printed states. [The composition](../../../src/experiments/math-layout/course/composition.ts)
owns both uses of the input. [The working equation](../../../src/experiments/math-layout/passage/working.ts)
owns the copies and substitutions. Let the existing rail, scroll coordinator
and proof clock drive the crossing, including direct seeks and reverse.

Review one reversible change. The working copy should rise, soften the words
only near the moving ink, transform during the crossing and settle into its
record with no residual shadow or double image. Protect the rail grip,
links, symbol inspection, reading order, existing timing, reduced motion,
list and print modes. Compare both moves on a phone and desktop. Use scoped
lab browser checks, unit tests, types and Theseus validation. Stop at this
visual decision. Keep the prior crossing available. No reader migration,
new proof, shared styling rule or promotion to a second lesson is included.

## What to look for

1. [Begin at the first printed line](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=lift#composition).
   Scroll slowly or press Play. The original stays on paper as the moving
   copy pulls clear. The grip stays on the rail as the sentence passes.
2. [Pause at the split](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=lift&at=.64#replace).
   Drag the grip a little in both directions. The two calls should be sharp,
   with soft edges to the shadow behind each. Inspect the upper x, follow
   **First use** and press Escape twice. Look for the same occurrence.
3. [Watch the two additions](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=lift&at=.54#square).
   Check whether the square remains easy to follow and whether you can
   comfortably finish reading the sentence as it clears. Try **Reading →
   Equation → Behind text** at the same instant. The earlier version remains
   the default. **Link to this moment** includes the selected view.

## What changed

One frame supplies path placement, the local blur and the inspection targets.
The lift uses the SVG viewport to draw the paths at size. Scaling the finished
surface softened thin strokes in the first phone comparison. The effect adds
no per-frame DOM measurement. The equation's own progress still runs for
2.4 seconds and 1.35 seconds respectively at normal speed. Forced colors,
higher contrast and reduced transparency select the earlier crossing.
Reduced motion defaults to the list. The three statements remain in print.

With the regular scroll length, the first substitution gets 54% more scroll
distance on desktop and 70% more on the phone. The figures below are CSS
pixels in local Chromium. Each cell gives active travel out of total travel
between printed centers. The check measures the slope of the linear operation
clock across 64 pixels of native scroll and returns to the same position.

| Viewport | Operation | Behind text | Over text |
| --- | --- | ---: | ---: |
| 980 × 880 | Split the call | 317 / 618 | 489 / 618 |
| 980 × 880 | Replace both calls | 317 / 619 | 490 / 619 |
| 375 × 755 | Split the call | 268 / 574 | 455 / 574 |
| 375 × 755 | Replace both calls | 268 / 574 | 484 / 603 |

On the narrower page, leaving room for the grip adds one line to the second
sentence. That explains 29 of its 216 extra active pixels. A paused equation
can obscure a word until you scroll again. The visual decision is whether
that trade is worthwhile, especially with larger text.

## Checks and limits

- `npm run visual:math-layout -- --grep 'lifted crossing'` covers the
  crossing, native reversal, switching, grip, keyboard, links, reflow and
  reading preferences. The expanded article selection passed 22 cases.
  The reflow check first caught a printed line 199 pixels from the reading
  line after a length change. It now stays within one pixel. The check also
  keeps the introduction and exercises free of unwanted scroll jumps.
- The lab typecheck and 238 unit tests passed. The repository typecheck,
  architecture checks, 7,688 tests, 11 equation preservation checks and
  production build passed. Existing chunk-size warnings remain. The
  equation inventory gained one scanned file and retains its 68 roots.
  `npm run visual:linear-equation` captured 39 reference states.
- This is a local Chromium review of one article. Other browsers, physical
  phones and reading comprehension remain untested. Keep this change separate
  from decisions about other lessons.
