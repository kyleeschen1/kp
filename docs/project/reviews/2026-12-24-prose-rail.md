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

## Reader appearance and headless libraries

December 25, 2026 · **First appearance loop approved · [review the candidate](#appearance-review)**

From the author's discussion after the enclosing rail trial, ending with
the request to reuse this work in a desktop LLM environment. The first
loop below was approved by “go on proposed loop”. The other projects are
independent possibilities. This changes no approved run, product priority,
workbench queue or promotion decision. The available conversation preserves
the author's turns more completely than earlier replies. Specific trial
values, project boundaries and the tests below are recommendations.

The author's latest preference is for ordinary ink to do most of the
work. Let the mathematics inherit it. Distinguish the important relationship
when there is something to say. Make the type fine and generously spaced,
the headings restrained and the stage persistent even with no visible rail.
The [earlier trials](#second-treatment--adjustable-spacing-and-ink) explain
why stronger math colors, a dramatic entrance, a pointer, a lifted equation,
more text between steps, moving the feather onto the stage and leaving a
copy at each stop were all worth testing. Keep those comparisons available.
The current preference favors short sentences, a thin line with no halo,
a local soft veil under the text and a single, steady working surface behind it.
Reserve long passages of scrolling for changes that need time.

### First loop for appearance

**Question for review.** Can I read the prose, follow the same input into
both places, and return to reading without feeling that I switched applications?
Use [One input, two places](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails#composition)
only, in the math layout lab's `passage.html` enclosing reader. The
[composition proof](../../../src/experiments/math-layout/course/composition.ts)
in `orders.fg.proof` supplies meaning. The retained KP Equation SVG supplies
the working drawing. Compare the restraint of Isolate x and the FTC graph
as visual references. Neither is a migration target.

1. **Trace one page from first paint to settled reading.** Record the
   baseline at desktop and phone widths, cold load and refresh. Follow the
   static [paper imports](../../../src/experiments/math-layout/passage/paper.css),
   [studio imports](../../../src/experiments/math-layout/passage/studio.ts),
   [preset values](../../../src/experiments/math-layout/passage/tuning.ts)
   and [final overrides](../../../src/experiments/math-layout/passage/enclosed.css).
   Record who sets each color, font, size, gap and stage dimension. Check
   computed results against the math metrics and written intentions.
   The active palette depends on live attributes. This is a plausible
   cause of the reported white flash. Capture the first frames with delayed
   scripts and fonts before attributing it to CSS, JS or the host window.
2. **Remove competing defaults in this path.** Give each setting a single
   owner. Separate page defaults, semantic colors, type and spacing, component
   rules, temporary interaction state and explicit reader overrides. Keep
   the studio as an editor of those values. Isolate old experiment selectors
   and remove superseded declarations once their callers are accounted for.
   Show a before/after ownership list. An extra override sheet alone fails.
3. **Set a typographic scale.** Use one adjustable reading size. The rails
   preset currently starts at 20 px for prose, 27 px for equations, 1.6
   leading and .01 em tracking. Try 1.75 and .025 em, a light Roman cut
   close to the math, a small heading scale and quiet controls. Compare a
   genuine light font with Latin Modern at reading size. Check actual font
   availability and stroke clarity. Derive measures, gaps, inset, formula
   size and controls from the base. Keep explicit optical sizes, rule widths,
   minimum hit areas and script metrics where needed. Preserve existing
   links and saved custom sizes. Reflow at large text and narrow widths.
4. **Try three appearances.** Paper for light, Graphite for neutral dark,
   Midnight for the familiar blue. Keep older palette links and custom ink.
   Use existing semantic roles. Test the same default foreground on prose
   and math, clear active/context contrast, legible muted text, visible
   keyboard focus and no emphasis-induced reflow. Establish the intended
   canvas and color scheme before enhanced content appears. Compare first
   paint with settled theme, explicit choices and static/print output.
   Document any flash outside page control. No new theme runtime is needed
   to judge this.
5. **Return one comparison for review.** Check `npm run typecheck:math-layout`,
   `npm run test:math-layout` and
   `npm run visual:math-layout:shared -- --grep 'enclosing layout studio'`,
   extending that scoped check for regressions. Compare the same opening,
   crossing, [split](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&at=.64#replace)
   and landing around 390 and 1280 CSS px. Reverse, enlarge text, hide
   controls and rails, inspect a symbol, reopen a link, unfold and return.
   Check reduced motion, print, selection and the optional tracking canvas.
   Report the cold-load evidence separately from screenshots of the final
   frame. A phone viewport cannot prove physical device performance.

Stop here for judgment of reading comfort, hierarchy, contrast and the
handoff. Preserve timing, gesture behavior, proof and glyph metrics,
positions in the argument, layer order and stage identity. No engine repair,
new rail vocabulary, graph restyle or global CSS sweep. The rollback unit
is this article's enclosed presentation, its defaults and accompanying
checks. After acceptance, try a second, structurally different page with a
graph and a table before standardizing anything across readers.

### What can travel to the desktop

The [host decision](../decisions/2026-10-30-editor-workbench-host.md)
points to the editor-owned ClojureScript Workbench. Treat it as a candidate
consumer until the actual desktop target is confirmed. In that checkout
`src/spindle/faces.cljs` already resolves serializable parents left to right,
then local attributes, and rejects missing parents and cycles.
`src/spindle/workbench/model.cljs` already retains a source revision, block,
range and snapshot. KP has [typed themes](../../../src/animation/semantic-visual-theme.ts),
a [DOM adapter](../../../src/rendering/semantic-visual-dom-theme.ts),
[URL state codecs](../../../src/reader/runtime/url-state-codec.ts) and
[article revisions](../../../src/experiments/math-layout/passage/source.ts).
These are starting points. Cross-host compatibility is untested.

Prefer small versioned data contracts and shared examples first. Use an
ordinary headless module for shared executable logic where both programs
benefit. A desktop host can keep a native implementation if a few common
fixtures cover the whole agreement. Extract a package once two consumers
exercise the same behavior and an independent build or release helps.
Run it without a DOM, validate malformed inputs and older versions, and
ensure the desktop import pulls in no site, renderer or model client.
Keep the [publication promotion criteria](../threads/portable-publication-platform.md#promotion-gate)
separate. The cost of a published library is ongoing compatibility work.

| Return when | Manageable project and finish line | Ownership and exclusions |
| --- | --- | --- |
| The desktop needs to cite an explanation | **Exact references.** Capture the second occurrence of an input at the split. Reopen it from a desktop excerpt after a resize, fold or theme change. Keep a source revision, semantic object, occurrence and step/progress separate from a view's optional display choices. Distinguish a missing or newer source from an exact hit. | Share a reference format, validation and resolution results. Let the host keep the excerpt, history, router, permissions and private conversation. A link can open KP in its own renderer. |
| Two surfaces need matching presentation after the appearance review | **Faces.** Resolve a shared example for body, annotation, selection and active input, including parent order, overrides, missing roles and cycles. Show where each value came from. Change the theme while paused without moving the playhead. | Share the small common vocabulary and tests. Map editor roles and KP identities separately. CSS, SVG, Canvas and WebGL consume appropriate values. Avoid a second global state store. |
| A desktop answer needs an interactive formula inline | **Math as a library.** Use the same directly authored object and bounded semantic LaTeX import. Compare role IDs, source spans, diagnostics, layout boxes and hit maps at two scales using supplied font metrics. | Separate meaning, evaluation, layout and optional rendering. Desktop can request a static or interactive view. Keep unsupported input explicit. A preview alone needs no math package. |
| A second host needs playback or comparison | **Time and correspondence.** Given a semantic moment, derive a deterministic frame for a move, seek, reversal or two simultaneous views at different scales. Require the same endpoint after interrupted playback. | Share correspondence, sampling and invalidation rules. Each host owns its clock, measurements, gestures, scroll, surface lifetimes and graphics resources. |
| A reused definition changes in several sheets or answers | **Dependency resolution.** Resolve a transclusion with version, provenance, backlinks and a dependency manifest. Change a definition, find exactly the affected readers and explain stale, missing and cyclic references. | Share resolution rules. Keep content access, transport, storage and publication policy local. Desktop may resolve entirely offline. |

My first portability trial would be exact references. It makes a desktop
conversation useful with the existing reader immediately and exposes which
identity really has to survive. If the only current need is coordinated
colors, the faces comparison can go first. Neither requires moving session
management, commands, model transport or the editor into KP.

### Other projects and occasions to return

* **When a second lesson needs a different amount of room**, distinguish
  showing new information, introducing a persistent object, explaining or
  focusing an unchanged part, inspecting, varying one parameter, zooming,
  deriving, changing representation, connecting objects and comparing a
  difference. Try a compact static block, a brief cue and an actual timed
  change on the same page. Keep identity, presence, attention, traces and
  duration independent. Does the text enclose each change without forcing
  a long rail for a definition? Reconsider subnodes only for a complex
  action that cannot be made succinct. Keep a readable list edition.
* **When investigating chunky motion or scaling to a chapter**, record
  autoplay, drag and fast scroll separately. Check input spacing, distance
  per frame, scheduling, full-page work, paint cost and optical shimmer.
  Inspect the [scroll coordinator](../../../src/tutorial/kp-tutorial-page-scroll-coordinator.ts)
  before changing observer thresholds or adding smoothing. Compare cached
  geometry on ordinary seeks with measurements on reflow and picking.
  Stress tens, hundreds and thousands of blocks, direct entry into a
  folded step, reversal and jumps across dormant sections. Can one retained
  SVG and optional WebGL surface change annotations without replay, stale
  paint or a scan of every block? See the [measured limits](2026-12-24-reading-review.md#what-the-measurements-support).
  Suspend expensive views first. Consider CodeMirror-like virtualization
  if justified by measurements and only with find, selection, accessible
  reading order, print and deep links intact.
* **When designing the next graph**, try *Intuitions in Trigonometry*.
  Start with one radius, an unwrapped angle and its point on the unit
  circle. Bend a radius into a unit arc, count radians and distinguish
  turns ending at the same point. Use FTC-like fine axes, sparse guides,
  upright readable labels, no default green. Show signed projections,
  six functions and singularities, symmetry, identities and angle addition.
  Then consider the squeeze limit, tangent velocity, derivatives, waves,
  harmonic motion and Fourier connections. Begin review at one quarter
  turn, with the same point read as coordinates and a complex number.
  Does multiplying by i agree with the rotation matrix? Later compare
  multiplication, powers, roots and Euler's formula. Keep angle winding
  and exact special values when a decimal view would lose them.
* **When the rotation needs to drive the drawing**, use the existing
  [typed math](../../../src/math/typed-semantic-math.ts) to apply the
  displayed matrix to a vector, then a parametrized curve. Compare rotating
  through an angle with interpolating matrix entries, which can collapse a
  figure. Check dimensions, domains, assumptions, exact versus approximate
  answers and unsupported operations. Keep computation, motion and appearance
  distinct. Test a common dependency graph with cached results and explicit
  inputs. Changing ink should repaint, changing metrics should relayout,
  changing the angle should recompute dependents. Can the same protocol
  support translation, rotation, scaling, color and asynchronous invalidation
  without making a face responsible for mathematical truth?
* **When comparing two or more representations**, build a small
  [reference table](2026-12-23-reference-tables.md) with angle, point,
  complex number, matrix and invariant. Link one row to the stage. Sort,
  vary one assumption, animate one cell, generate a cloze, show the
  counterpart that nearly fits and explain the difference. Test narrow
  screens by preserving what must be compared simultaneously. A selected
  row with pinned context can replace a wide table for lookup. If a proof
  needs both sides together, provide a wider view, pan or a dedicated
  comparison. Keep a complete phone reading path and let desktop add linked
  reference and working panes. Reading size, density, explanation depth
  and motion should be independently adjustable.
* **When deciding how to publish linked sheets**, try one edited object
  included in two lessons, a pinned assessment and an offline copy. Compare
  dependency-aware rebuilding with cached server rendering. Resolve a
  consistent revision set for each reading session. Decide which views
  follow reviewed updates, which pin snapshots and how to show differences.
  Retain server-delivered readable HTML, stable anchors and reserved space
  before enhancement, with static export, search, print and offline use.
  Serving every request dynamically cannot by itself guarantee freshness.
* **When a concrete non-math caller appears**, test chess variations and
  rule legality versus strategy, games with actions, hidden information,
  simulation or payoffs, music with overlapping events, scores and several
  clocks, or screenplays with scene order, character knowledge and competing
  interpretations. Can reference, comparison, evidence, uncertainty and
  time transfer while each domain keeps its own rules? Defer a general
  object framework until the overlaps are demonstrated.

Keep the earlier [object and authoring record](2026-12-23-math-layout-lab.md#from-math-layout-to-connected-explanations)
for overlapping syntax and role annotations, genealogy, pattern matching,
block transformations, teacher curation, competence-aware generated
tutorials, subject switches and the market comparison. Return to
[math typography and parent changes](2026-12-24-math-rendering-and-spacing.md#how-good-is-the-type)
for integrals, optical scripts, containment, spacing in flight and adversarial
KaTeX/MathJax comparisons. Return to [sharing and rewind](2026-12-24-sharing-and-rewind.md)
and [interaction ideas](2026-12-24-math-rendering-and-spacing.md#what-a-hand-can-discover)
before choosing per-glyph reuse, transforms in depth or jitter for focus.

## Appearance review

December 25, 2026 · One input, two places · visual judgment pending

Start at the [opening](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails)
to see the title and rules. Try **Play** and **Reverse**, then **H** to
hide or restore controls. At the split compare the same instant on
[Midnight](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&at=.64#replace),
[Graphite](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&theme=Graphite&at=.64#replace)
and [Paper](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&theme=Paper&at=.64#replace).
Use **Layout → Manuscript** to compare them in place. Try
[Latin Modern with the earlier spacing and periwinkle](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&layout=%7B%22face%22%3A%22roman%22%2C%22leading%22%3A1.6%2C%22tracking%22%3A0.01%2C%22math%22%3A%22%23a9b8ff%22%7D)
to judge the typography separately from the original layout.

At 1280 px and 390 px, compare the opening rules and the second
instruction. Try **Large · 32** and watch the wrap. Keep the stage at
the same semantic instant while switching themes.
Can you follow the input into both positions without a separate color
for math? Compare the thin strokes on light paper with Midnight. Check
whether the quiet instruction still gives enough context during reversal.

| Concern | Previous owner | Trial owner |
| --- | --- | --- |
| Canvas | Shared paper followed by a live palette override | The build writes the presets from `tuning.ts` in the head. The URL chooses a preset before the first stylesheet paints. The studio updates that same choice and releases it on exit. |
| Type and measure | Several trial styles, a fixed 20 px column unit and a separate phone multiplier | `paper.css` uses the preset's reading unit, 23 em measure, 1.75 leading and .025 em tracking. Latin Modern Roman is now the trial default. `depth.css` keeps the other face choices and stage fit. |
| Math | Independent default hue and size | Ordinary ink follows prose. During the operation the existing emphasis signal can strengthen it. Formula size follows the reading size at 1.35× within the existing 20–38 px control range, with a further fit limit on the stage. Explicit sizes and inks can still be saved. |
| Rail and controls | Overlapping stationary, depth and enclosing styles | `enclosed.css` owns the trial's rail treatment and control chrome. The proof, spacing clock, optical cuts, playhead and SVG ownership are unchanged. |

Holding the entry script and fonts in Chromium reproduced the pale
`#fcfbf8` canvas before Midnight and Graphite. The new test compares
the pre-enhancement canvas and reading width with the settled document.
The default width now matches and all three palettes start on their
intended paper. Slow fonts can still swap, the static list still becomes
an animated reader, and a browser's blank window before HTML arrives
is outside this check. Phone evidence is viewport emulation.

Reproduce with `npm run visual:math-layout:shared -- --grep 'enclosing layout studio'`
against the shared server. It captures opening, cold and ready states,
font comparison, split, enlarged text, crossing and landing. Color and
spacing preferences remain local to this lab. The shared renderer and
the proposed ecosystem libraries have no new dependency on the trial.

### Typography and graph correction

The first candidate used Source Serif 4 Light for prose. The author
still saw several typefaces and inconsistent sizes, thick graphs
and overly fine strokes on white. Chromium confirmed a system font on
the toolbar. KP Equation uses outlines derived from Latin Modern Math.
The matching Latin Modern Roman text cuts now load with the initial
article, with Source Serif kept as an explicit comparison.

Compare the two graphs on [Paper](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&theme=Paper#check)
and [Midnight](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails#check).
Change the input, follow the two points, and compare the tick labels
with the controls. Each tick is positioned from the same projected
point as the SVG mark, in the document's own type. Axes and curves
use non-scaling strokes. The moving guide keeps its normalized dash
in path coordinates so it starts empty.

Paper adds `--ink-grade: .26px` in `paper.css` to the text, mathematical
outlines and plot strokes. The dark presets add zero by default. This is
a paint adjustment and can be changed without moving a line break.
The scoped browser check reads the fonts Chromium actually used and
varies the grade while checking layout. Rail behavior, timing and
scroll distance remain separate review questions.

## Simplicity and performance

The first loop established the type family, grade and graph treatment.
The next question is how close the reader can feel to ordinary text while
keeping the same live mathematics.

**Loop 2 · Simplicity and performance (approved).** Use only
[One input, two places](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails)
in the passage reader. Keep the KP Equation SVG, `orders.fg.proof`,
semantic timing, alternate editions, gestures, URL restoration and print.
First measure native scrolling, jumps, reverse travel, frame and layout
work, and compare short and long documents. Bound steady scroll work and
diagnose uneven progress. Keep that checkpoint independently reversible.
Then try a single reading size, 1.15em display math and 1.25em headings,
one spacing unit and controls on demand. Leave the rail and illustration
behind the prose with soft local occlusion. Compare the cost with and
without occlusion. Review on a phone and desktop before generalizing.
Can the reader follow the moving symbol, read the crossing line immediately
and recover the same instant by link? Leave blur, shadows and 3D lift aside.

**Loop 3 · Rail semantics and mathematical computation (proposed).**
Distinguish static reading, explanation of an unchanged object and a
transformation. Reserve long travel for motion. Keep stage ownership
through the transitions. Try computing a rotation from the displayed
matrix and deriving the equation, graph and table from the same state.

**Loop 4 · Intuitions in Trigonometry (proposed).** Build a substantial
lesson around one persistent circle. Connect turns, radians, projections,
identities, limits and complex numbers. Show why multiplying by `i` and
applying the quarter-turn matrix give the same point. Reuse those objects
for an interactive reference table and deep links into the explanation.

### Scroll evidence

Run `npm run visual:math-layout:shared -- --grep 'reader performance'`
with the shared Vite server. Chromium at 390 × 844 sampled 48 frame
callbacks including one-pixel native scrolling and reversal. At the
original defaults the largest single step was 2.22% of a move. With
extra travel under just the two transformations it was 0.67% in one
run. The exact first sample varies with rounding from a fractional URL
position. The tradeoff is more space between instructions. Playback
wrote the article position 78 times before and 48 times after. Skipping
redundant pause updates also cut the native layout count from 94 to 47.
The median frame stayed near 16.7 ms. This tests a 60 Hz browser and
does not measure high refresh hardware, real touch inertia or GPU time.

Six distant jumps in synthetic documents with 10 and 1,000 real section
anchors reached the intended passages. The page adapter built an ID index
on every frame even with cached geometry. Average ID reads went from
12.8 and 1,002.8 to 2.8 for both. The coordinator projects at most five
blocks and retains up to three nearby IDs. Initial geometry and full
invalidation still scale with the number of anchors. This is evidence
about the coordinator, not a thousand live illustrations.

### Reading review

Open [the article](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails)
and read down through the substitution, then scroll back. Try
[the second instruction over the equation](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&at=0&hold=read.0.77#square)
and [the plots on Paper](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&theme=Paper#check).
Judge whether the line reads immediately, whether the equation feels
stationary behind it, and whether the longer transformation earns its space.

Press **H** or tap the blank space beside the moving equation to toggle
the tools. Tab to **Show reading tools** at the beginning, or use
**Explore this example** to change the graph input. Selecting a sentence
still returns to its start. A repeated in-page link to the current proof
fragment restores the requested moment even when the hash stays unchanged.
Opening a fresh URL and following an in-page link are covered separately.

The defaults are 20 px for text and labels, 23 px for display math and
25 px for headings. The spacing unit is half the reading size. Display
size still respects the studio's range, explicit overrides and available
width. At large reading sizes the comparison table can pan within the column.
Only live enclosing rails open with tools hidden. The older studies keep
their own controls.

In the final 390 px Chromium sample the largest one-pixel step was 0.76%
of a move. Crossing with and without line masks gave the same median
frame interval (16.7 ms) and 95th percentile (17.6 ms). The sum of
main-thread Paint events was 5.6 and 6.0 ms respectively over the sample.
This small difference is within run-to-run variation. The measurement
does not establish a speed advantage for either treatment.

This is a candidate for human review. After approval, check a second
article with a different illustration before adopting shared defaults.

## Compact scrolling comparison

The longer transformation rails cost too much space. On the same
`passage.html?stage=rails` article compare three ways to read the two
substitutions on compact paper. Native scrolling triggers timed playback,
hybrid scrolling eases toward the exact requested fraction, and resistance
spends more native scroll distance on each change. Use the same short
terminal rule, stronger Paper lettering and unchanged graph lines.

Keep the KP Equation SVG, `orders.fg.proof` and its operation times,
the static edition and existing reader URLs. One local, reversible trial
with one checked commit. No catalogue changes, scroll event cancellation,
new renderer or Loop 3. Check slow travel, reversal, rapid skipping, grip,
links, controls, narrow screens and reduced motion. Use the scoped type,
unit and browser checks and validate the project graph. Reserve the end of
this pass for verification. Stop at one visual comparison, before choosing
or promoting a default. Can a reader skim freely yet follow a substitution?

### Review the three clocks

Start with [Hybrid](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&scroll=hybrid).
Scroll slowly past “Use the same input twice.” Stop partway and reverse.
The ink eases to the scroll fraction with a 55 ms time constant. Grab the
line for a direct seek. Then try a fast skip to the worked example.

Open [Native](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&scroll=native).
After the sentence clears, a small forward scroll starts the authored
move. Stop scrolling and watch it finish. The two moves take 2.4 and
1.35 seconds at normal speed. Reverse within the change or press Escape
to pause. Leaving the interval can cut playback short.

Try [Resistance](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&scroll=resistance).
The page translates over extra native scroll space during the operations.
At the midpoint an 8 px scroll moved the paper about 2 px in Chromium,
versus 8 px for the other two. Ordinary reading returns to full speed.
The browser owns the wheel and touch events. Check trackpad feel and
whether a fast fling still lands naturally on your device. Browser find
and physical mobile momentum remain unverified.

Press **H** or tap the blank space beside the working expression, then
choose **Reading → Scrolling** to change modes. **Long rails** restores
the prior treatment. The comparison is opt-in. A copied moment includes
the mode and the displayed proof position. All three use the original
renderer, with one page coordinator scheduling any extra settling frames.

Compare [Paper](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&scroll=hybrid&theme=Paper)
with the original light treatment. Prose and graph labels add 0.55 px
of ink, math adds 0.45 px, and graph strokes retain their 0.26 px grade.
At the default size, Chromium measured a 136 px middle rail and a 98 px
terminal rail ending about 30 px below the final equation's center.
The next heading clears it by 39 px. These are observations at 390 and
1,280 px widths, not fixed layout targets.

## Hybrid refinement

Hybrid felt best in the compact comparison. Make it the working default
on the enclosing `passage.html?stage=rails` article. Keep the prior fixed
55 ms response and uniform travel available for comparison. Let readers
try 35, 55, 85 or 120 ms, adapt to scroll speed, and spend different parts
of each move on the split and the two replacements. Test reversal under
lag and direct, unsmoothed dragging. Preserve native page movement, fast
skips, exact links, explicit long rails, other treatments, static reading,
and the authored timing and KP Equation paths in `orders.fg.proof`.

One reversible local trial and one commit including focused type, motion,
browser and graph checks. Reserve the end of the pass for verification.
Stop for a reader comparison after this one example. No catalogue roll-out,
new renderer, or further curriculum work. Does a slow hand feel connected
to the ink while a coarse wheel tick remains readable?

### Comparison

Open [Hybrid at the split](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&at=.42#replace)
and [fixed 55 ms at the same split](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&response=fixed&timing=uniform&inertia=55&at=.42#replace).
Scroll a few pixels, reverse, then drag the rail directly. Repeat at
[the two replacements](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails&at=.565#square).
Press H and scroll down in Reading to change one setting at a time.
Use `scroll=long` to revisit the extended layout. Bare `passage.html`
retains the earlier behind-text example.

The default 55 ms is a base time constant. Fine to coarse input scales
it from 45% to 130%. A reversal shortens the response to at most 22 ms.
If the scroll target is still ahead, the ink stops advancing while the
hand catches up. After 50 ms without further input it can close the gap.
By move assigns 18% of existing travel to the highlighted event and
distributes the other 82% uniformly. These are trial values. Direct
drag bypasses the time filter and play retains the proof's authored clock.

In a Chromium run at 390 px, 24 one-pixel scrolls followed by 24 back
produced 47 distinct proof positions. The median frame interval was
16.7 ms and the 95th percentile was 17.4 ms. Physical trackpad and phone
momentum still need human judgment. The touch check caught a covered
equation accepting a tap beside the live ink. Both the covered wrapper
and SVG now leave that gesture to the page.

## Loop 3 · One turn, two descriptions

Approved after the Hybrid review. A returning toolbar interrupts reading.
First isolate tool visibility on the enclosing composition page. Inspect
idle load, incidental interaction and deliberate access without changing
`orders.fg.proof` or the KP Equation stage. Check touch, keyboard and
static reading, then checkpoint that fix independently.

The next question for readers is whether a single point can make a matrix
and complex multiplication feel like the same operation. Use one local
`rotation.html` exemplar on the math-layout host. Let a typed rotation
act on a vector and project KP Equation notation, one retained SVG plot,
numerical values and the complex product. Try read, introduce, explain,
transform and compare passages. Give motion extra space and keep ordinary
reading short. Preserve native scrolling, direct inspection, accessible
static text, reverse and linked positions. Check algebra, seek equivalence,
phone and desktop geometry and the built page before a second checkpoint.

One interactive pass, two bounded changes with time reserved for verification
and backup. Estimate tens of minutes with a one-hour ceiling. Allow local
repairs to those paths. Stop at a working comparison for human judgment of
attention and pacing, an external blocker or a pause. No shared framework,
catalogue changes, full trig chapter or library extraction.

### Review the rotation

Read [A quarter turn](http://127.0.0.1:8217/experiments/math-layout/rotation.html)
from the top. Notice when the first column takes focus. The point should
stay still through that explanation. Only the turn gets extra scroll
distance. Its sentence stays in view while the two coordinates change.
Scroll back from the conclusion and watch the same circle retrace the arc.

At [45° in numbers](http://127.0.0.1:8217/experiments/math-layout/rotation.html?angle=45&form=numbers#turn),
switch to Symbols. Judge whether the two equal coordinates are easy to
find in both views. Drag the angle or use the arrow keys, then open Link
to return to that angle and form. The five rows below the explanation
provide alternate entries. Compare [the quarter turn on Paper](http://127.0.0.1:8217/experiments/math-layout/rotation.html?theme=Paper&angle=90#turn).

The local lesson compiles a KP typed matrix product once, reads its rows
for notation and checks multiplication by the corresponding complex number.
It uses one SVG circle and fixed KP Equation digit positions. The graph,
values, and angle links share the same rotation. Native scroll runs Hybrid
through the moving interval. The slider takes direct control. Reduced motion
and short windows leave angle changes to explicit interaction. With scripts
disabled the built lesson retains its explanation, equations and table.

On [the composition article](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=rails),
idle time alone did not reproduce the toolbar report. A normal click on
the introduction did. H, explicit controls and a touch on empty stage
paper retain access. Check whether the header reappears with no input on
the original device.

## Loop 3.5 · A captioned reader

Approved after the embedding discussion. Readers should be able to
follow one change without searching the stage for its explanation.
Keep the existing rotation page as the reference. In a separate
`captions.html` on the same host, embed two independently collapsible
views of that rotation between ordinary paragraphs. Retain KP Equation,
the SVG plot, and the typed rotation model. Give the heading, caption
and mathematical operation a common resting position. Try the yellow
arrow as a slider thumb, let prose travel freely outside the operation
and give commentary a gentler catch. Keep at most two subjects in focus.
Use the manuscript typography and ink grades across the views.

One reversible article trial including shared styles, focused type and
model checks, and Chromium checks of narrow and wide reading, independent
links, reverse, direct control, collapse, and static access. Budget one
interactive pass of up to an hour including checks and backup. Stop for
judgment of attention, spacing and motion once this example works, or
at a blocker or pause. Keep the existing reader behavior, external faces
work, general embed protocols and the larger chapter outside this trial.
Promotion needs visual acceptance and a different caller.

### Review the captions

Open [the captioned article](http://127.0.0.1:8217/experiments/math-layout/captions.html)
and scroll past “Read the point.” The text should slow gently. At “Turn
toward i” the arrow moves onto the slider. The caption and graph stay
together while you turn or rewind. Judge whether the reader can keep
looking in one place as control passes back to the prose. Compare
[the original lesson](http://127.0.0.1:8217/experiments/math-layout/rotation.html).

Start at [45° in the numeric matrix](http://127.0.0.1:8217/experiments/math-layout/captions.html?angle=45&form=numbers#matrix-follow).
Drag, switch to symbols, collapse and reopen. The angle should survive.
The chain link addresses the selected moment. Only one block at a time
leads the explanation. Short windows and reduced motion leave the angle
to the reader. The printed and script-free editions retain the text.

The shared-server cold-load check exposed a race with external CSS.
Before it arrived, the canvas could be transparent and the column could
span 1,264 px instead of 500 px at a 1,280 px viewport. The initial HTML
now supplies the manuscript colors and column measure. The caption check
also blocks external styles and fonts to exercise that boundary directly.
Phone layouts were checked in Chromium emulation. Physical touch and
the feel of the handoff remain for review.

## Loop 3.6 · Midpoint reader

The first caption trial still asked readers to choose among simultaneous
readouts. Keep the thin vertical rail and pin the reader's arrow at half the
usable height, moving it lower only to fit the stage. Let the faint bar
travel with its sentence and hold the text during the turn. Give a small
circle the stage first, then introduce each necessary representation.
Reuse the composition article's graph weights, manuscript spacing and
KP Equation outlines for mathematical labels including theta.

One reversible revision of `captions.html` on the shared math-layout host.
Keep the rotation model, KP Equation, SVG and Hybrid scrolling, the existing
rotation lesson and both links. Limit changes outside the article to the
shared graph, type and math-label treatment and preservation checks. Use
standard type, model and Chromium checks, including reverse, seek, short
windows and script-free reading. Allow one interactive pass up to an hour
with time for verification and backup. Stop at a visual comparison, a real
blocker or pause. Judge breathing room and continuity before trying another
caller or promoting this beyond the experiment.

### Review the midpoint

Start [at the opening](http://127.0.0.1:8217/experiments/math-layout/captions.html).
Follow the triangle until it stops halfway down the screen. The thin
vertical rail stays in the text. The faint horizontal bar approaches with
its sentence. Scroll slowly through contact and reverse partway through.
Judge whether the handoff feels continuous and the lighter circle leaves
the vector easy to follow.

In [the matrix at 45°](http://127.0.0.1:8217/experiments/math-layout/captions.html?angle=45&form=numbers#matrix-follow),
switch to Symbols. Compare θ in the matrix with θ in the question and
reference headings. Each label uses KP Equation at its own baseline,
with a separate inline MathML reading. Try [the light version](http://127.0.0.1:8217/experiments/math-layout/captions.html?theme=Paper&angle=45#circle-rotate).

Both 844 px viewports place the bar at 422 px. A 600 px window puts the
matrix bar lower to clear the header. When fewer than six reading ems
remain for text, or with reduced motion, the slider works independently
of scrolling. These are Chromium checks. Physical mobile scrolling and
the optical balance between stages still need judgment.

## Loop 3.7 · Rotation and contact

The previous trial still felt uneven in weight and timing. Compare the
frozen 45° unit circle with the function composition notebook plot in
`captions.html` on the shared math-layout host. Use the existing rotation
model, SVG, KP Equation and the composition value graph. Try a single
fine pen, blue vector, amber angle, lighter and wider dark typography,
and one reading position slightly below center. Carry the Hybrid motion
through contact and release so the caption holds through the whole turn.

One reversible interactive slice. Keep the vertical rail, direct control,
links, static access, existing notebook and rotation reference. Limit
shared changes to extracting the required drawing and styling and checking
preservation. Standard type, unit and Chromium checks. Allow up to an hour
including verification and backup. Stop for judgment of the comparison
and live handoff, pause or a blocker. Font production, catalogue promotion
and unrelated lessons stay outside this trial.

### Review the drawing and timing

Open [the frozen comparison](http://127.0.0.1:8217/experiments/math-layout/captions.html#graph-study).
The left plot comes from the composition notebook with its original
function and input. On narrow screens the plots stack. Compare stroke
weight at the endpoints and where the axes intersect. The rotation uses
a single 0.8 px pen on dark paper. Its amber degree label sits under the
fixed foot of the arc to stay clear of the radius through small angles.
The dark reading uses softer ink and wider tracking with the existing
Roman cut. The font outlines themselves are unchanged.

Scroll into [the lesson](http://127.0.0.1:8217/experiments/math-layout/captions.html)
and follow the bar through 90° and back. It meets the arrow at 56% of
the stable viewport where space permits. The turn uses about 55% of the
viewport in scroll distance, followed by one reading em of travel at 90°.
Check whether the text feels still through the end and releases naturally.
At [45° in symbols](http://127.0.0.1:8217/experiments/math-layout/captions.html?angle=45#matrix-follow),
compare the blue result with the radius and the amber θ with the arc.

Sampling an 82 px step across the endpoint initially saw the document
move ahead of the ink. The scroll event now compensates for the page
movement immediately. Hybrid settles the remaining travel on a shared
clock. The regression samples the bar and angle across release and reverse.
The physical feel of scrolling remains a human judgment.

## Loop 3.8 · Cartesian studies

The rotation still lacks the presence and consistency of a printed
coordinate plane. Give the reader and author a single page on which to
compare axes, major lines and subdivisions before revisiting choreography.
Use the unit circle as the lead specimen, the composition notebook's
Graph2D projection, the rotation model, SVG and KP Equation on the shared
math-layout host at `cartesian.html`. Show the same settings across ten
specimens, including the secant limit, a transformed grid and a jump.

One reversible experiment with live controls for ink, geometry, type,
palette and width. Preserve equal scales for geometric views, readable
labels, static inspection, direct addresses and independent reader pages.
Check the numeric geometry, scoped types, Chromium on phone and desktop,
and the built sheet. Reserve time for review and backup within one
interactive hour. Stop for visual judgment, pause or a real blocker.
No rail edits, global standard, font production or renderer migration.
After review, try an accepted treatment on a separate caller before reuse.

### Review Cartesian studies

Open [the comparison](http://127.0.0.1:8217/experiments/math-layout/cartesian.html)
and scrub the angle. The three drawings use one pen width and the same
coordinates. The distinction is the amount of reference ink. Look for
the lightest grid that still helps you read a value. Compare the result
on [a moving secant](http://127.0.0.1:8217/experiments/math-layout/cartesian.html?view=minor#secant)
and [a changing basis on paper](http://127.0.0.1:8217/experiments/math-layout/cartesian.html?theme=Paper#transform).
The blue lattice in the latter is the transformed object and stays in
all three views.

Use Tune to change the whole sheet and Copy link to preserve a choice.
Widths are upper bounds within the available column. Choose a single
treatment for a wider plot. Subdivisions closer than five CSS pixels
are suppressed and labels thin out independently of the lines.
The shared host and isolated Chromium checks cover narrow viewports,
restored positions and play controls. The built default drawings remain
readable without scripting. The ink settings are provisional.

## Loop 3.9 · Paper and direct WebGL

Let readers judge a heavier Paper edition against warm dark palettes in
the Cartesian sheet on the shared math-layout host. Keep Midnight available.
Calibrate a common ink control against reading text, KP Equation, SVG and
direct WebGL with no change to advances or plot dimensions. Pair the
accepted product saddle section with a planar SVG reading of the same
source. The section model owns its slice, clipping and camera. Keep the
Graph3D projection, GPU lease and retained buffers. A saved address should
open on the same view. Provide an explicit static alternative when WebGL
is unavailable. Review legibility, color and the face-on match together.

One reversible trial commit including a bounded backport from product
e569f06a7. Preserve the ten studies, older readers and package dependencies.
No catalogue changes, Three.js retirement or edits to the other checkout.
Use scoped types, math-layout tests, shared Chromium, preview build and
Theseus validation. Limit this interactive pass to an hour including a
closeout reserve. Stop for visual review, pause or an external blocker.
Try another caller only after review.

### Review ink and a section

Start with [Paper](http://127.0.0.1:8217/experiments/math-layout/cartesian.html)
and vary Weight. Check whether the same setting works for prose, labels,
equations, points and curves. Tune allows independent adjustments. Compare
[Graphite](http://127.0.0.1:8217/experiments/math-layout/cartesian.html?theme=Graphite)
and Plum for a darker edition, or Carbon for monochrome.

Open [the saddle](http://127.0.0.1:8217/experiments/math-layout/cartesian.html#saddle).
Move Slice, then use Face on and Return. The section should remain visible
at crossings and agree with the SVG curve at the end of the turn. On a
narrow screen the views stack. The surface requires WebGL 2. The section
alone remains available in SVG, including after context loss.

The local player files derive from the product checkout's animation-player
at e569f06a7. This trial adds a paired pen, tunes the surface, draws the
section last and groups the SVG paths by role. The other checkout and
the shared Three.js consumers are unchanged. Phone checks use Chromium
viewports. Physical display weight and the preferred palette need review.

## Loop 4.0 · Four views of the unit circle

See whether a single mathematical object can support four memorable
illustrations. Give the reader one full composition at a time in
circle.html on the shared math-layout host. Explore projections, arc
measure, waves and repeated rotations with distinct typography, ink,
motion and interaction. Share the angle, existing rotation model,
reader clock, local fonts, SVG and KP Equation. Preserve ordinary reading
without scripts, direct links, keyboard access and reduced motion.

One reversible gallery commit with scoped host registration. Keep other
readers, shared renderer defaults and the Cartesian comparison unchanged.
Verify the geometry and continuity, scoped types, production build,
shared Chromium at phone and desktop width, and Theseus records. Reserve
closeout within an interactive hour. Stop for visual judgment, pause or
a genuine blocker. Review the compositions before any wider use.

### Review the unit circle

Open [Shadows](http://127.0.0.1:8217/experiments/math-layout/circle.html#shadows).
Drag the point and reflect it. Which ruler reading stays the same?
Follow the same angle into [Measure](http://127.0.0.1:8217/experiments/math-layout/circle.html#measure)
and watch the tangent shrink as one radius winds around the rim.
[Wave](http://127.0.0.1:8217/experiments/math-layout/circle.html#wave)
pairs height with a trace. [Powers](http://127.0.0.1:8217/experiments/math-layout/circle.html#powers)
uses repeated multiplication to build a five-pointed star. Try 137°
and 144° to compare the two patterns.

Judge the typography, visual hierarchy and the moment when each drawing
explains the idea. The four subjects use a single angle, retained SVG
paths, the rotation example extended by quarter turns, KP Equation and
the reader timeline clock. An address preserves the angle and selected
view. Temporary construction steps are local to playback. The designs
are provisional. Phone checks used Chromium viewports.

## Loop 4.1 · Intuitions in trigonometry

Try one familiar reading column at `trig.html` on the shared math-layout
host. Use the composition notebook as the reference for a quiet Cartesian
drawing. Follow one point through angles, radians, coordinates, the unit
circle identity and a sine wave. Keep the circle model, KP Equation and SVG.
Check that the prose and diagram work together at phone and desktop widths,
including dragging, reversing and jumping. Preserve existing readers and
the four illustrations. One reversible article commit includes scoped
host registration, tests and review notes. Reserve closeout within an
interactive hour. Stop for visual review, pause or a genuine blocker.

### Review the reading experience

Open [Intuitions in trigonometry](http://127.0.0.1:8217/experiments/math-layout/trig.html).
Drag the blue point to the top, or focus it and use the arrow keys.
In [Coordinates](http://127.0.0.1:8217/experiments/math-layout/trig.html#coordinates),
hover or tap each equation to isolate a leg. Reflect the point and check
which coordinate changes. In [Wave](http://127.0.0.1:8217/experiments/math-layout/trig.html?theme=Graphite#wave),
scroll forward and back. Look for the shared height at the peak and trough.
Judge whether the diagram feels like part of the reading column and
whether the smaller circle remains clear beside the trace.

Paper is the default. Manual angles are local to the current pose. The
final turn uses the caption rail’s duration and native sticky positioning.
Reduced motion shows the completed wave immediately. Without scripts,
the opening figure, equations and five sections remain readable.
Phone checks used Chromium viewports. Broader reuse awaits visual review.

## Loop 4.2 · Changing your coordinates

Try one new article at `basis.html` on the shared math-layout host. Can a
reader distinguish moving the frame from moving a vector? Keep the vector
fixed at (2, 1). Read its two components, turn the reference directions,
compare both frames on one stage or side by side, and link the inverse
formula to the matrix columns. Use the typed rotation, KP Equation, SVG,
the caption rail timing and the trig article as the reading reference.
Try graphite, controlled focus and depth locally. Preserve existing
readers, themes and renderer contracts. One reversible article commit
includes host wiring, checks and notes. Check fixed endpoints, live
coordinates, input and rewind, layout work, narrow and wide Chromium,
scoped types, production build and task records. Reserve closeout within
an interactive hour. Stop for visual review, pause or blocker. Any
promotion needs visual acceptance and a second example separately.

### Review the fixed vector

Open [Changing your coordinates](http://127.0.0.1:8217/experiments/math-layout/basis.html).
Follow the two steps to the arrowhead. At [Turn the axes](http://127.0.0.1:8217/experiments/math-layout/basis.html#rotate),
drag the positive first axis or use the slider. At 90° the new coordinates
are (1, −2). Reverse and watch the same path back. At [Compare](http://127.0.0.1:8217/experiments/math-layout/basis.html?tune#compare),
switch columns mid-tilt and try side by side. Does the overlap convey
two ways to reach one point? At [Why the inverse?](http://127.0.0.1:8217/experiments/math-layout/basis.html?tune#matrix)
select a matrix column or a coordinate. The optional Drawing settings
control glow, attenuation and tilt independently.

The tilted grid uses an orthographic projection around the vector. Only
the deliberate split view adds a second arrow. Entry, reversal, drag,
interruptions and reduced motion were checked in Chromium with a separate
script-free production check. Phone sizes are emulated. The shared-host
40-step forward and reverse sample observed zero application rectangle,
computed-style or offset-height reads and zero path, point or viewBox
rewrites. Chromium still counted 40 layouts (5.64 ms total), 3.76 ms of
script and a 17.5 ms 95th percentile frame interval. This is a local
sample. Resizing and starting a drag still require geometry. No GPU or
physical phone performance claim follows from the sample.

## Loop 4.3 · Graphite parabola

Use the supplied 1418 × 700 screenshot as the reference for one quiet
Cartesian graph at `parabola.html` on the shared math-layout host. Check
that the reader sees parchment ink over neutral measure lines, a brass
point at (2, 2), and steel guides. Use the Graph2D projection, the exact
quadratic x²/2 and KP Equation in a static SVG. Compare at the original
size and narrow Chromium widths. Scope is a reversible page, local palette,
registration, scoped type and build checks, tests and evidence. Preserve
the existing readers and defaults. Reserve verification and closeout
within an interactive hour. Stop for visual feedback, pause or blocker.
Review the calibration before adapting the basis lesson or sharing styles.

### Review the parabola

Open [the calibration](http://127.0.0.1:8217/experiments/math-layout/parabola.html)
at 100% zoom. Compare the axis weight where the curve touches the origin
and the contrast between the guides and grid. The reference is 709 × 350
CSS pixels at 2×. On narrow screens the outer columns fall away. The
mathematical lettering uses KP Equation and the tick numerals use the
system sans. Letter shapes will differ from the screenshot.

The Chromium capture at reference size sampled the field #242526,
grid #363839, axis #858684, curve #D5D2C8, guides #71899E and point
#BCA47A. These are local calibration values. The production page ships
the SVG without a client module. Recheck against the shared host with
`npm run visual:math-layout:shared -- --grep 'parabola layout studio'`.

## Loop 4.4 · Height and slope

The user accepted the graphite parabola. Try a single successor at
`focus.html` on the shared math-layout server. A learner should be able
to separate the equal readings at 2 by moving to 3, inspect an equation,
a table and a derivative, and return to the same input. Use KP Equation,
Graph2D, the compiled quadratic and its symbolic derivative. Try larger
labels, full-width axes, positive arrows, warm identity colors and local
emphasis. Compare a CSS 3D overlay with adjacent views. Keep depth, glow,
shadow and ink occlusion independently adjustable outside normal reading.

Preserve the calibration and existing readers. One reversible experiment
includes local page, host wiring, checks and review notes. Check numeric
truth, direct input, interrupted focus and return, responsive layout and
reduced motion in Chromium, scoped types, production build and records.
Reserve closeout within an interactive hour. Stop for visual review, pause
or blocker. Broader use needs acceptance and a separate second caller.

### Review height and slope

Open [the graph](http://127.0.0.1:8217/experiments/math-layout/focus.html)
and choose Derivative. At 2 the ring surrounds the gold point. Select
the example at 3 to separate the height of 4.5 from the slope of 3.
Drag horizontally or use the slider. Try a negative input as well.
Select Height or Slope to follow one quantity across representations.
Hold a view to inspect it temporarily, or hold Space on its button.
A tap or Enter keeps the view. Escape releases inspection.

Compare [the superimposed equation](http://127.0.0.1:8217/experiments/math-layout/focus.html?x=3&tune#equation)
with [the adjacent table](http://127.0.0.1:8217/experiments/math-layout/focus.html?x=3&beside=1#table).
The Compare button places the graph alongside another representation,
stacking them on small screens. The derivative overlay shares the
graph's exact axes. Only the equation and table send the graph back.
In the first link, open Drawing settings below the reading. Judge
whether perspective adds useful separation once glow, shadow, ink
occlusion and dimming can each be turned off. Reduced motion suppresses
perspective and transitions.

This is a local Graphite trial. The static page presents the graph,
rules and table at 2. Interaction and address restoration require
JavaScript. The browser checks cover Chromium at desktop and phone
widths. Recheck the shared host with
`npm run visual:math-layout:shared -- --grep 'height slope layout studio'`.

## Loop 4.5 · Ink and surface

The snapshot has a darker field than the approved parabola. Compare
both on one sheet at `materials.html` on the shared math-layout host.
Keep the same ink, geometry and reading order in each pair. Use the
supplied rectangle and measured sRGB colors, the calibrated Graph2D
parabola, KP Equation and a projected Graph3D saddle. Show seven pigment
families and let the reader compare rest, focus and recession before
adding glow, cast shadow and perspective independently.

This single experiment, host wiring, checks and review notes are one
reversible unit. Preserve existing lessons and palettes. Check the
geometry and palette, direct links and return, visible paint in Chromium
at desktop and phone widths, static production output, scoped types
and task records. Reserve verification and closeout within an interactive
hour. Stop for human visual judgment, pause or blocker. A wider change
requires acceptance and a distinct second caller.

### Review ink and surface

Open [both backgrounds](http://127.0.0.1:8217/experiments/math-layout/materials.html)
at 100% zoom. At a 1356 CSS pixel viewport, the left passage reproduces
the supplied two-column composition at half the PNG dimensions. The
prose uses STIX Two Text and the notation uses KP Equation. Letterforms
and stroke edges differ slightly. The two grounds are #191A1C and
#242526. The three added areas use fixed sRGB washes derived from the
Display P3 capture. The old area stays just above its own ground.
The other four washes, rose and mauve inks are provisional.

Start in Rest. Check how easily the new strips separate from the
original area. Choose Focus or Recede and follow the corner, the
point on the parabola and the section at y = 1. Select a swatch to
try the same ink on all three. Reset ink restores the original
assignments. On narrow screens switch directly between Charcoal
and Graphite to avoid scrolling through pairs.

Try [the section with glow](http://127.0.0.1:8217/experiments/math-layout/materials.html?state=focus&glow=1#surface)
and switch glow off. Judge shadow and perspective separately. The
saddle is a fixed SVG projection using the notebook's 3D model.
Perspective tilts the drawing as a whole and is suppressed with
reduced motion. This sheet leaves the shared theme unchanged.

Recheck with `npm run visual:math-layout:shared -- --grep 'materials layout studio'`.

## Loop 4.6 · Cartesian lines

The approved comparison isolates how much annotation the parabola needs.
On the shared math-layout host, `lines.html` should open with positive
axis arrows, a fine curve and three delicate KP Equation labels. Compare
the same Graph2D quadratic on Charcoal and Graphite. Add a selected
reading and then a complete scale without moving the graph. Compare
pen weights, added glyph stroke, four parchment inks and three treatments
of the numerals while keeping geometry fixed.

Keep this to one reversible study with its host, checks and review notes.
Preserve the calibration, materials page and shared theme. Check selected
values, unchanging coordinates, rendered stroke and visibility, narrow
layouts and restoration. Run scoped types, unit checks, Chromium on the
shared host, the production build and record validation. Reserve closeout
within an interactive hour. Stop for visual judgment, pause or blocker.
Any adoption elsewhere requires acceptance and a separate caller.

### Review Cartesian lines

Open [the unnumbered comparison](http://127.0.0.1:8217/experiments/math-layout/lines.html).
Both grounds use warm ivory (#C9C5B8). At the vertex, compare the
1.5 px axes with the 1.05 px curve. Try None and 0.15 px for the added
stroke on the three labels, then compare Previous. Each Previous option
restores that specific pen treatment while preserving this composition.

Switch to [Quantitative](http://127.0.0.1:8217/experiments/math-layout/lines.html?detail=quantitative)
to see the point and its two projections. Compare upright, slanted and
small slanted numerals in [Reference](http://127.0.0.1:8217/experiments/math-layout/lines.html?detail=reference).
The slant uses the KP Equation outlines at 11 degrees. The smaller
variant uses 88% of the original size. The crop on narrow screens
retains equal units and the arrowheads. Select one background on
phones to keep the controls close to the graph.

The static page shows the qualitative pair. With scripting, the URL
retains control choices. Recheck on the shared host with
`npm run visual:math-layout:shared -- --grep 'cartesian lines layout studio'`.
