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

## Fourth treatment · Illuminated

Compare [Dark manuscript](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=lit&at=0&hold=read.0.5#replace)
and [Luminous paper](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=lit&paper=light&at=0&hold=read.0.5#replace)
at the same crossing in *One input, two places*. Both use the existing
composition proof and KP Equation SVG in the passage reader. Select
**Reading → Equation → Quiet rail** to return to the continuous line.

* Scroll slowly through “Read the rule” or press **Play**. The triangle
  disappears under the paragraph. The words and their own indented line
  light together. On dark paper the active ink is white, with pale blue math.
  On light paper the active ink has a dark core and a white halo.
* The copy starts changing as the last line clears. Watch it settle halfway
  between paragraphs just as “Now replace” reaches the reading line.
  **Reverse** should retrace the same handoff. The last rail runs to its end.
* Under **Layout → Behind the prose**, compare the four treatments at
  **Crossing**. **Lighting** adjusts the glow, the cover behind each line,
  the wash across the paragraph and the blur behind the words. The line
  bounds update on layout changes. Scrolling reuses them. At phone width,
  check whether the inline call stays readable over the moving copy.

This remains an article experiment. The unqualified page still opens with
Behind text. Use the scope checks above and `npm run visual:math-layout:shared`
for the live server. The final choice of contrast and feathering is open.

## Fifth treatment · Stationary stage

Try [Stage · read ahead](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=anticipate#replace).
Press **Play**, then **Reverse**. The same KP Equation SVG shows both
substitutions from the composition proof. Its baseline and left edge stay
put while the two instructions scroll. Only **Reading → List** retains
the written steps in this treatment.

Compare [Stage in front](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=front&at=0&hold=read.0.5#replace)
and [Prose in front](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=back&at=0&hold=read.0.5#replace)
at the same crossing. Both start the operation after the words clear.
Read ahead lights the instruction below the equation and starts changing
the math as the first line reaches it. Judge whether that leaves enough
reading time, especially when the foreground equation covers a link.

Use **Layout → Stationary stage** to adjust alignment, indentation, shadow,
rail brightness and the advance distance where applicable. **Math ink**
compares five colors. The stationary modes are confined to this reader.
Check the live server with `npm run visual:math-layout:shared -- --grep 'stationary layout studio'`.

## Sixth treatment · Fixed line

Open [first contact](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=line&steps=contact&depth=above&at=0#replace)
and press **Play**, or drag the plain line. The blue manuscript passes
behind one KP Equation SVG. The line and baseline stay put for both moves.
The top of an instruction reaching the lower tip starts the operation.
Its last line clearing the upper tip finishes it. Scroll back through the
gap to check that the result waits for the same edge on the way back.

The two moves retain the composition proof's timing. The overlap distance
is the line height plus the wrapped instruction height. The line reserves
the largest equation and the rising branch of the split before playback.
**Layout → Stationary stage → Stage padding** changes the clearance.
**Layout → Spacing** controls the minimum height and space for reading.
**Reading → Line style** compares the plain line with a bottom-up progress
fill and a stationary triangle. Check the [second crossing](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=line&steps=contact&depth=above&marker=fill&at=.5#square)
at phone width to judge how much of the instruction the math should cover.

`npm run visual:math-layout:shared -- --grep 'fixed line layout studio'`
checks the live crossing, wrapping, keyboard, drag and playback. Dragging a
stationary stage uses viewport displacement throughout the gesture so the
scroll generated by seeking cannot advance the operation a second time.

## Selective lift and larger type on the fixed line

Start at [contact](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=line&steps=contact&depth=selective&layout=%7B%22size%22%3A28%2C%22align%22%3A100%7D&at=0#replace)
and drag slowly in either direction. The prose lights up before contact,
interrupts the line and passes over the resting equation. During the split
the two input groups rise above the words and share a translucent shadow.
They settle behind the prose again. The line stays centered on the stage.
The passage uses 28 px Latin Modern on desktop and 24 px on narrow phones.

At [the second crossing](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=line&steps=contact&depth=selective&layout=%7B%22size%22%3A28%2C%22align%22%3A100%7D&at=.5#square)
compare **Layout → Depth** at the same instant. In Selective lift, the
power and plus stay behind the words. Whole lift brings them forward too.
Always above and Always behind keep the layer order fixed. Compare reading
sizes and **Palette → Prose** faces. **Type & depth** adjusts math size,
lift, ink, spacing, read ahead and feathering. Check how easily you can read
the instruction before the first copy splits, especially on a phone.

The working paths keep their original addresses through each change of
layer. At [the split](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=line&steps=contact&depth=selective&layout=%7B%22size%22%3A28%2C%22align%22%3A100%7D&at=.64#replace)
select each `x` and check that one belongs under the square and the other
comes after the plus. `npm run visual:math-layout:shared -- --grep 'depth layout studio|fixed line layout studio'`
checks both selections, the four treatments, the alternative typefaces,
phone wrapping and playback in this example.

## Earlier fixed line · Action labels

[Read the first action](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=line&steps=actions&at=0&hold=read.0.55#replace).
Select **Use twice** or **Substitute** to expand the corresponding
instruction, then press Play or drag the line. Check that the text clears
the working baseline before the input moves and that the result stays
still long enough to inspect. The starting settings use a 460 px column,
20 px prose, 17.5 px actions and 27 px parchment math on blue-black paper.
The rail keeps its draggable area. Its ink is just over half a pixel wide.
The math starts 20 px to the right of the rail and stays behind the prose.

**Reading → Steps** also opens [both explanations](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=line&steps=explained#composition)
or plays the [continuous derivation](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=line&steps=continuous#composition).
A short action reserves the first fifth of its scroll distance for reading,
then shifts attention to the inputs until 35%. The operation runs to 75%
and leaves the rest for study. Longer explanations delay the start as needed
to clear the equation. Autoplay preserves the proof's two operation durations.
Continuous mode uses the full distance for the two moves without added holds.

**Original crossing** restores the previous contact timing. **Layout** still
offers the depth, ink and typography comparisons. Check the reader with
`npm run visual:math-layout:shared -- --grep 'action layout studio'`.

## Current treatment · Enclosing rails

Open [One input, two places](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails#composition)
and press **Play**. Each sentence owns the thin line below it. The next
sentence ends that line and passes over the still equation. Look for a
handoff in the brightness of the words and lines, a local feather under
each line of prose and a clear view of the split after the words pass.
The math brightens during motion and settles near the middle of the rail.
Drag either line back through the change or use the arrow keys.

**Layout → Manuscript** compares Midnight, Observatory, Violet and
Graphite. **Math ink** changes the mathematics independently. The new
reading treatment always puts the stage behind the text. Fixed line lab
retains the earlier depth and action comparisons separately.

At [the split](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&tracking=webgl&at=.64#replace)
set **Reading → Rails** to Hidden and play through the second substitution.
**Layout → Track inputs** uses one WebGL 2 canvas to underline the two
bound inputs. It shares KP Equation's frame and coordinate system. The
same canvas stays mounted across the gap, both operations and reversal.
Turning tracking off releases the context. The default SVG view needs no
WebGL. This experiment is confined to the composition article.

`npm run visual:math-layout:shared -- --grep 'enclosing layout studio'`
checks rail placement, dragging, phone wrapping, palette changes, shared
stage identity, context restoration and release.
