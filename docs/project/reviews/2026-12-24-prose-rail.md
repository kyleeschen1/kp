# Read first, then watch the substitution

December 24, 2026 · [One input, two places](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=prose#composition)

Put the article's full-width prose in front of its retained KP Equation SVG.
Use fine type and local feathering. Connect each instruction to its result
with an inset rail. Focus the words and prepare the existing composition
behind them. Begin the operation after the words pass the equation.
Aim for about 100 pixels between paragraphs in Regular. Keep earlier views,
the existing proof, playback durations, links and inspection.

One reversible experiment covers this article and focused checks on desktop
and phone widths. Review the focus change, legibility and clearance before
considering other lessons or graphs.

Choose **Reading → Equation → Prose first**, then press **Play**.
Pause [under the first sentence](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=prose&at=0&hold=read.0.5#replace).
The input gains emphasis behind the words. The rule below the paragraph
brightens with it. Drag through [the split](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=prose&at=.56#replace)
and back. Check the clearance above the rising copy and the sensitivity of
the grip. Generous gives more room for manual movement.

The gap in Regular is 5.35 em including the printed equation. The largest
settled equation box determines the focus region at layout time. Movement
begins after the bottom of the passage clears the upper edge. The two
operations still take 2.4 and 1.35 seconds. Behind text remains the default.

`npm run typecheck:math-layout`, `npm run test:math-layout` and
`npm run visual:math-layout -- --grep 'prose first rail'` check this
candidate. The wider article checks cover inspection, links, playback and
reversal. Chromium viewport captures cannot establish physical phone performance.

## Second treatment · adjustable spacing and ink

Open [the composition](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=prose#composition)
and choose **Layout**. This replaces the first Prose first treatment on
this article only. Behind text is still the default. The composition proof,
its named calls and replacements, and the KP Equation SVGs still supply the
steps and the two branches. The presentation and its checks can be reverted
together without changing the proof.

1. At **Departure**, look for the original staying on the page while its
   copy separates. Try Reverse. Each line should return to its predecessor.
2. At **Crossing**, compare Ink and graphite with Burgundy. The rail,
   sentence and relevant input take the color in sequence. The starting
   treatment uses a halo at the letters with zero global dimming. Compare
   the second, longer expression at phone width.
3. At **Transform**, check that both branches clear the words. Their common
   center follows the lift of the second copy. **Landing** should finish
   with no sudden change in ink. Check [the middle line](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=prose#twice)
   with **Guides**. Its default padding is equal on both sides. The stage
   can grow beyond its requested minimum to fit the math and clearance.
4. **Save A** and **Save B** store two settings locally. **Copy link**
   includes the settings, the reading options and the current proof position.
   Press **H** to hide or restore the controls, or tap the page to restore.
   The stroke sliders adjust the painted outlines while preserving advances.

The scope checks are `npm run typecheck:math-layout`, `npm run test:math-layout`
and `npm run visual:math-layout -- --grep 'prose landing|layout studio|prose first rail'`.
The landing check compares actual path bounds just before the handoff with
the stationary line in both substitutions. Review the timing and legibility
before considering another article. Arbitrary custom colors can reduce contrast.

## Third treatment · Quiet rail

Open [One input, two places](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=quiet#composition)
and press **Play**. The passage uses the same composition proof and retained
KP Equation SVG. Latin Modern Roman supplies the prose and italic letters.
Compare with **Reading → Equation → Prose first**. Switching presets retains
the current operation and the previous layout choices. Behind text remains
the unqualified page default. This is one reversible article experiment.

* The pointer stays on one vertical line. At [the crossing](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=quiet&at=0&hold=read.0.5#replace)
  the complete paragraph takes focus without moving. Inspect the inline call
  where it passes over the working copy at phone width.
* Each equation sits at the center of its interval, including the first and
  last. A static result stays put as the pointer continues. The next copy
  separates at the next paragraph and starts transforming at its lower edge.
  Check [the last half](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=quiet&at=1&hold=after.0.5#square)
  and try Reverse. The post-result time is adjustable under Layout → Motion.
* Drag near a tick to settle on it. Native scrolling remains unsnapped except
  for pixel rounding. Click prose to reread it. With focus on the pointer,
  up and down visit results, left and right visit passage edges, Shift with
  arrows makes fine steps, and Home and End reach the outer rail ends.
* Use `npm run visual:math-layout:shared` with the server on port 8217.
  The clock and reflow checks run in `npm run test:math-layout`. The trial
  covers the static and moving equations here. Graph and code hosts keep
  their previous behavior pending visual review.
