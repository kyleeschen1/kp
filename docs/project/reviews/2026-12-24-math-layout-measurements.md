# What the math layout lab measured

These are local observations from the [overnight proposal](../2026-12-23-math-layout-overnight.md).
Review the pictures separately. Timing samples include whatever else was running
on the machine. No timing here is a release budget.

## A table with an empty row

[Try Reserve, Close and Transpose](http://127.0.0.1:8217/experiments/math-layout/night.html?view=vacant-row&at=400).
Run `npm run visual:math-layout -- --grep "vacant row|vacancy pass"`. The
[playback probe](../../../tests/math-layout-vacancy-probe.browser.spec.ts)
uses the built page, each engine alone, Chromium 149.0.7827.55, reported
platform MacIntel, device scale 1. The [registration check](../../../tests/math-layout-vacancy.browser.spec.ts)
shows both versions together.

KP and CSS receive the same 12 SVG cells containing 28 marks including
a fraction. Only nine cells start visible. Both prepare four layouts, use
the transposed layout as home, carry four cells outside that layout, then
return them. KP uses intrinsic box dimensions. Grid receives equivalent
baseline struts, batches four layouts, reads their placements, and inverts
the final positions for FLIP. One host plus 9 + 12 + 8 + 12 cells explains
Grid's 42 reads. Both also need a shared container width before preparation.
The count excludes that one measurement and browser-internal layout work.

| One run, milliseconds except counts | KP | Grid |
| --- | ---: | ---: |
| Initial placement and mounting, excluding creation of shared ink | 0.6 | 3.5 |
| Placement reads per preparation | 0 | 42 |
| Resize preparation at 375 px, down from 1260 px | 0.2 | 0.6 |
| Median / p95 frame interval | 16.7 / 16.8 | 16.7 / 17.7 |
| p95 synchronous input handler | 0.2 | 0.1 |
| Batch of 120 direct seeks | 3.7 | 2.8 |
| Observed style attribute mutations / child additions | 2491 / 396 | 2491 / 396 |
| Calls to monitored geometry APIs during playback | 0 | 0 |

121 input events advance once per animation frame from start to finish
and back. A second batch jumps by 431 thousandths modulo 1001 without
waiting for paint. Mutation counts cover the board in both phases,
including ownership changes. All original cell nodes survived. The probe
wraps `getBoundingClientRect`, `getClientRects`, `getBBox` and
`getComputedStyle` during playback. It cannot detect all synchronous work.
Frame intervals include the browser's refresh cadence. Time inside the
handler excludes asynchronous painting.

Eleven paired positions differed by at most 0.0344 CSS px in sampled
left edge or baseline at desktop width. The narrow comparison rechecked
baselines while carrying the row. An earlier run comparing serialized
transforms reported the same 2491 mutations per engine, with 16.7 / 17.6 ms
frame intervals for each and 6.1 / 5.9 ms batches respectively. Comparing
numeric poses now skips unchanged transforms before serialization and a
repeated seek causes zero board mutations. The mutation count did **not**
fall in the mixed workload. Neither run establishes a playback winner.
The concrete difference for this example is how each obtains placements.

## Playback from a prepared fraction

[Start with prepared data](http://127.0.0.1:8217/experiments/math-layout/prepared.html?at=910)
or [recompute the endpoints](http://127.0.0.1:8217/experiments/math-layout/prepared.html?mode=relayout&at=910).
Run `npm run visual:math-layout -- --grep "prepared slot plays|dev and built prepared"`.
The [browser check](../../../tests/math-layout-prepared.browser.spec.ts) collects
requests from Vite's built preview and looks up the actual modules in each
chunk. The build computes the display plan for case 01. Its separate data
module contains marks and bindings, including a duplicate description of the
copy. It is a deliberately plain serialization of this fixture.

### How much ships

Values are raw / gzip bytes. Recompress each distinct requested build file
at level 9, including fonts. Local response headers, map files, the module
audit manifest, HTTP overhead and the rest of the build are excluded.
The two web fonts already use WOFF2 compression. They and KaTeX's stylesheet
remain even in the prepared example.

| Cost by requested file group | Prepared | Rebuild in browser | Original comparison sheet |
| --- | ---: | ---: | ---: |
| HTML | 2,100 / 878 | 2,100 / 878 | 4,720 / 1,740 |
| JS outside the next three groups, including UI and clock | 15,792 / 7,247 | 15,950 / 7,401 | 18,139 / 8,147 |
| Prepared data module | 6,139 / 830 | 0 | 0 |
| Layout and binding chunks, including font metrics | 0 | 80,267 / 20,111 | 80,267 / 20,111 |
| Reference chunks including KaTeX and MathJax | 0 | 0 | 2,108,987 / 691,358 |
| Styles | 33,559 / 9,794 | 33,559 / 9,794 | 36,179 / 10,306 |
| Fonts | 42,712 / 42,766 | 42,712 / 42,766 | 58,316 / 58,439 |
| Total | 100,302 / 61,515 | 174,588 / 80,950 | 2,306,608 / 790,101 |

The comparison page serves a dozen examples, alternate renderings and
accessibility markup. Only the first two columns are a matched fraction.
Saving one plan cost 830 gzip bytes and avoided about 20 KB of compressed
layout dependencies here. Shared layout code amortizes across a book. Data
cost per equation, the wider font inventory and accessibility requirements
need measuring before extrapolating. Code splitting can change these byte
counts with later lab entries.

### What runs

Use [the named workload](../../../tests/math-layout-playback-probe.ts),
Chromium 149.0.7827.55, 1260 × 890. In the prepared mode the browser
rejects any unknown script, the two reference engines, metric table,
parser and slot compiler. The sampler, clock, retained SVG and control
code also serve the live reader. The SVG contents matched over eight
seeks including release, restoration, mid-branch and return. The unit
suite compares all 1001 sampled positions after a serialization round trip
in both styles. Only display style is shipped as prepared data.

- One local run took 38.7 ms to import prepared data and 8.3 ms to mount.
  The live control took 19 ms to import, 1.4 ms to prepare and 0.6 ms to
  mount. These figures exclude document startup and font readiness, and
  include local interception overhead. Initial import varied substantially
  across runs. Over 51 warm alternating styles, median prepare and remount
  were each 0.1 ms, close to timer precision. CSS resize of the prepared
  page to 375 px triggered no equation preparation.
- 161 inputs on successive frames cover forward, interrupt and reverse,
  then jump to distribution. Frame intervals had median 16.7 ms, p95 17.2
  and max 17.6. The corresponding synchronous input times were 0.1, 0.2
  and 0.2 ms. One repeated position made zero SVG writes. A separate
  batch of 400 nonadjacent seeks took 16.6 ms without intervening paints.
- The SVG retained all 15 instances. Thirteen received updates, with
  1,044 attribute mutations during the frame sequence, 6,034 across
  the entire workload, including 303 opacity changes. Zero SVG child
  insertions or removals. Fifteen instrumented geometry methods and getters
  threw if called during this run. None were called. A separate 500 DOM
  point queries took 0.6 ms with 250 hits on alternating targets.
- A separate 2,048-seek Chrome heap sampling pass at a 512-byte interval
  included short-lived objects. Estimated allocated bytes were 11,162,572
  total, with 4,380,636 attributed directly to the sampler and 4,692,664 to
  SVG playback. The rest includes transport and instrumentation. Allocation
  is distinct from retained heap. Timing and memory samples used separate passes.
- Another 41-position pass traced the whole page. Chromium reported 40
  Layout, 40 UpdateLayoutTree and 79 Paint events, with five observed
  layer IDs and a peak of five layers. This includes the controls. The
  trace cannot attribute all work to the equation. Avoiding JavaScript
  geometry queries still leaves rendering work in the browser.

During the combined check a dev-only load of MathJax failed once with
a script syntax error. An isolated rerun passed. Vite's transformed script
was 9,974,676 bytes, compared to 1,849,625 installed. The local server now
returns the original classic script at that exact path and the whole-factor
check compares the bytes. The precise transient cause remains uncertain.

## A fraction in a paragraph

[Read both columns](http://127.0.0.1:8217/experiments/math-layout/night.html?view=prose).
Try Narrow, then Lift and Split. The same [prepared poses](../../../src/experiments/math-layout/night/paragraph-frame.ts)
drive both fractions. The inline word expands from the common factor to
the original numerator, then contracts. The available space changes at
rest in the second column. One run of `npm run visual:math-layout -- --grep "prose holds"`
used the development page in Chromium 149.0.7827.55 at device scale 1.
Each distance below is relative to the top or left of its own reading column,
in CSS pixels. Width 243 used a 375 px viewport. The others used 1260 px.

| Column width | Lines at Start → Lift when resizing | Shift of “stays” right | Following paragraph moves down | Following paragraph up from Lift to Split |
| ---: | --- | ---: | ---: | ---: |
| 483 | 2 → 2 | 60.10 | 40.75 | 42.34 |
| 283.5 | 3 → 4 | 60.10 | 74.35 | 75.94 |
| 243 | 3 → 4 | 51.52 | 63.72 | 65.09 |

The reserved column had zero displacement within each width. On the
narrower columns it used an extra line even at rest. That is a real
cost for a paragraph. Reserving vertical space around a display equation
and keeping inline transitions short is worth testing with readers.

The [browser probe](../../../tests/math-layout-prose.browser.spec.ts)
compares the first inline glyph's SVG baseline to an adjacent zero-height
inline box. The observed differences rounded to 0.00 px. At seven positions
per width including a return, each visible factor's measured glyph-box
center landed inside its button. No horizontal overflow was reported.
These are local measurements of the tested sizes and font faces.
The check covers keyboard and pointer activation separately. It does not
establish whether a reader can follow the movement.

Extracting the existing retained SVG painter from its clock also allowed
two independent displays to consume one sample. A rerun of the prepared
page probe on this build gave 62,170 bytes gzipped including fonts against
81,625 for live layout. Prepared equation data remained 830 bytes gzipped.
Build chunk composition can change shared JS and CSS size.

## Static reference comparison

[All twelve rows in display and inline styles](2026-12-24-math-layout-extents.md) give baseline placement, absolute extents and signed differences from KaTeX and MathJax. Start at the nested radicals, where equal widths hide different clearance.

## Two flat renderers and a camera

[Open at the moving copy](http://127.0.0.1:8217/experiments/math-layout/night.html?view=two-paints&at=910).
Compare the two boxes with the guides on, then off. Open the camera and
use Turn, Split and Edge on. The second factor covers the first at the
last angle. Try selecting the first factor in either flat panel.

- The two panels consume one serialized [case 01](../../../src/experiments/math-layout/slot-motion.ts)
  and the same 15 [sampled poses](../../../src/experiments/math-layout/night/paint-sample.ts).
  The [SVG painter](../../../src/experiments/math-layout/slot-player.ts)
  updates glyph transforms and stretches the rule. The
  [HTML painter](../../../src/experiments/math-layout/night/paint-flat.ts)
  uses one absolutely placed span per mark and a zero-width baseline
  strut per glyph. Both still use KaTeX fonts. The click centers use the
  advance between a and its opening fence, specific to this specimen.
- The optional [WebGL 2 panel](../../../src/experiments/math-layout/night/paint-webgl.ts)
  draws just the bar and two spheres with Three. HTML draws the upright
  letters. KP's camera and batch projection map the same points. A covered
  center no longer offers a button. This is a bounded occlusion check for
  those markers. There is no WebGL equation renderer in the experiment.

Run `npm run visual:math-layout -- --grep "one prepared sample|projected labels meet|unavailable camera|closing while camera"`.
The [probe](../../../tests/math-layout-paints.browser.spec.ts) used Chromium
149.0.7827.55 at device scale 1. Flat poses were sampled 15 times each
at 1260 and 375 px including jumps, reversal and return. WebGL actually
rendered into a 960 × 480 drawing buffer. The development route supplied
the readings. A separate built-page check disabled WebGL 2.

| Compared quantities | Maximum observed distance, CSS px |
| --- | ---: |
| HTML strut baseline vs SVG first character baseline | 0.01194 |
| Two-dimensional glyph origins | 0.01782 |
| Rule position, width or height | 0.01435 |
| Flat hit center vs corresponding flat hit center | 0.00004 |
| WebGL marker centroid vs HTML label center, at 910 | 0.04556 |
| WebGL marker centroid vs HTML label center, at 1000 | 0.02468 |

Numbers round upward. No sampled visible text box crossed a flat panel's
clipping boundary. Coordinate agreement does not imply identical
rasterization, contrast or selection quality. The camera probe compared
22 visible labels with color-separated pixel centroids at three angles
and both widths. The two covered readings had zero rear-marker pixels and
no exposed rear button. A [separate test](../../../tests/math-layout-paints.test.ts)
compares projection math with the Three camera at all 1,001 slider
positions and all three angles. The angles are discrete choices.

After close, context loss, document hiding, a cached page departure and
final disposal, the pool returned to zero active leases. Delaying the
module and closing it before arrival left zero leases or canvases. The unavailable
case kept both flat views interactive. This comparison measures registration.
GPU throughput and support across browsers remain open questions.

## Changing the example without reauthoring the motion

[Try the import](http://127.0.0.1:8217/experiments/math-layout/night.html?view=latex-input&at=910).
Replace the input with `y=\frac{f(u+u)}{d+1}+z`. Read it with `f`
undeclared. In **Lesson vocabulary**, choose Scalar. Select each
product and each `u`. Then change the meaning of `f` to Sine function.

This is a second fixture in the original slot, with no new animation.
It deliberately gives the two addends identical spellings and introduces
a possible function. Under the elementary algebra convention a bare `u`
is a free variable. A letter followed by a group still needs a decision.
The denominator restriction remains `d ≠ −1` throughout.

| Author contribution | Structured input | Bounded import |
| --- | --- | --- |
| Replace the numerator | `makeFractionStep("f","u","u")` | Edit 3 letters in the original 22-character equation |
| Specify meaning | The three scalar positions include the factor role | Supply one new lesson declaration for `f` as a scalar |
| Check | Pass the step to `directEquation` and `slotPlan` | Pass the resolved reading to `importedStep`, then its checked step to `slotPlan` |
| Additional handwritten mappings, coordinates or timing values | 0 | 0 |
| Source selection | Only occurrence IDs | Index 8 for `f` and indices 10 and 12 for `u`, counting from zero |

The existing constructor generated eight role bindings for each route.
One source factor has two verified descendants. The two original addends
remain distinct, each with one destination. The slot still uses 15 tracks.
Ten starting x coordinates changed. Measured width in em went from
7.22127 to 7.57290 in display style and from 5.89301 to 6.13915 inline.
The two routes agree on both plans and all 1,001 integer slider samples
per style. The test also evaluates both right-hand sides at the same 27
combinations of factor, addend and denominator parameter.

The [independent authoring test](../../../tests/math-layout-author-cost.test.ts)
uses Node 26.15.1. Run `npm run test:math-layout`. The
[browser test](../../../tests/math-layout-author-cost.browser.spec.ts)
runs via `npm run visual:math-layout -- --grep "a second author"`.
It exercises the import on the lab host. The direct button still builds
the original `a(b+c)` control. The new direct input lives in the test.
Typing the new equation requires no source edits. The [saved input
and declaration](../../../src/experiments/math-layout/prepared-formula.ts)
live together. The test builds its direct counterpart independently.

The exercise exposed a presentation cost. Two different controls both
said “f in fu”. The inspector now adds the product number when spellings
coincide, distinguishes edited input from menu examples and names its
fixed direct control. The rewrite diagnostic now locates a declared
function instead of blaming the unchanged denominator. These changes
touched three lab modules including the study title. No new route,
layout or choreography was needed.

An undeclared `f` stays unresolved. With sine declared the equation has
a meaning but cannot use this distribution. An explicit `\cdot` resolves
multiplication but lacks the necessary ink binding. A third addend and a
multi-letter factor also exceed the two-product animation. This measures
the work for one authoring substitution with an existing outer equation.
It supplies no estimate of teacher time, model accuracy or the cost of a
new kind of transformation.

## Can a prepared fraction run without KaTeX?

**Yes for these two prepared inputs.** Open
[case 01](http://127.0.0.1:8217/experiments/math-layout/prepared.html?mode=independent&at=910)
or [the repeated products](http://127.0.0.1:8217/experiments/math-layout/prepared.html?mode=independent&example=repeated&at=910).
Choose Product 2, drag back to Restore, then return to the split. Look for
the selected factor in the original LaTeX. Select either full equation
to copy it. The two fixed readings are native MathML. The moving text is
SVG. Only complete equations get MathML.

[Compilation](../../../src/experiments/math-layout/prepared-formula.ts)
runs the bounded reader and checks the distribution while building.
The same recursive layout places the rows and the fraction with one
[alternative set of measurements](../../../src/experiments/math-layout/mono-control.ts).
At the 1,000-unit em of the [existing Regular subset](../../../src/assets/fonts/README.md)
I used FontTools 4.61.1, the best character map, glyph set, horizontal
advances and BoundsPen on the CFF outlines for the 13 distinct characters.
Each advances 525 units. Plus and equals both center at 306 units above
the baseline. The new profile moves the rule to that axis. A file fingerprint
pins the measured subset. Unmeasured letters and unsupported structures
raise a layout gap. A missing font stops the example.

Run `npm run visual:math-layout -- --grep "independent prepared fraction|missing independent font|prepared slot plays"`.
The [built Chromium probe](../../../tests/math-layout-prepared.browser.spec.ts)
checks requested files and module membership. It rejects KaTeX, MathJax,
their fonts, the parser, layout and compilation chunks on the independent
route. Neither example requested them. The browser reported the custom
Kinetic Press New Computer Modern Mono face on the moving factor. All
14 letters and signs were within 0.0103 CSS px of the measured advance
at a viewport width of 1260. An initial 0.1 SVG-unit test failed at
0.2623 units, a difference smaller than 1/64 CSS px at this scale.
The test now compares screen units with a 1/32 px limit. The advance
measurement does not check shape or reader preference.

| Final built requests for case 01 | Total bytes | Gzip bytes | Of which font bytes, gzip | Prepared data, gzip |
| --- | ---: | ---: | ---: | ---: |
| Existing font, prepared | 104,690 | 62,946 | 42,766 | 830 |
| Existing font, live layout | 179,315 | 82,595 | 42,766 | 0 |
| Independent face, prepared plus two MathML endpoints and selection | 81,467 | 58,491 | 44,051 | 1,107 |

Same request counting and level-9 recompression as above. The one
independent font costs 1,285 compressed bytes more than the other two
combined. Most savings came from the smaller stylesheet. The whole
comparison sheet requested 791,287 gzip bytes in this build. It does
much more work. These numbers apply to one build and include shared chunks.

The KP Mono control tests a dependency boundary. Monospaced letters
change spacing and italic corrections. It covers neither mathematical
alphabets nor script placement, tall operators, roots or stretch assemblies.
The shared build still installs KaTeX, imports its tables for other modes
and packages the references for the original comparison sheet. Accessible
markup in these two examples does not establish screen reader support
across platforms. A production font decision and removal of the dependency
are both open.
