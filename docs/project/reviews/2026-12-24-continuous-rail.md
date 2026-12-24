# Read a derivation through a continuous stage

December 24, 2026 · [One input, two places](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow#composition) · [Previous review](2026-12-24-lifted-rail.md)

A reader following two substitutions should have the duration of the stage
to read each sentence. Let the rail begin the handoff when the leading edge
of the next passage reaches the bottom of the stage. Bring its text forward
shortly after, while the outgoing passage recedes. Both remain above the
equation. Keep a soft halo close to the letters and leave open paper clear.

Use [the existing composition](../../../src/experiments/math-layout/course/composition.ts)
and its two identified input sites, the article's retained KP Equation SVG,
its three printed statements and the tutorial clock. Emphasize the input
before it moves. Open space for both uses, let the second copy emerge,
then hold the result. Pass through the written middle line seamlessly.
Prepare the parentheses and the attached exponent before the additions.
Restore plain ink and a single printed statement at the end.

Review this one local stage on desktop and a narrow viewport. Preserve
the two earlier views, links, direct manipulation, reverse, inspection,
list, print and accessibility preferences. Check timing and geometry with
the lab tests, types, browser captures and Theseus validation. One reversible
commit includes the candidate and evidence. Stop for visual review of pace,
legibility and the crossing before discussing a second example. No promotion,
new shared renderer, new teaching source or production rollout.

## Reading the candidate

Press **Play** from [the first line](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow#composition).
Then try each moment with the grip or the arrow keys. **Reading → Equation**
selects **Continuous**, [Behind text](http://127.0.0.1:8217/experiments/math-layout/passage.html?at=.64#replace)
or [Over text](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=lift&at=.64#replace)
at the same mathematical instant. The unqualified article keeps the earlier
Behind text view. **Link to this moment** includes the choice and the position
within the reading pause.

| Moment | What to watch |
| --- | --- |
| [The sentence crosses](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow&at=.31#replace) | Read the bold line. The input is still visible through the spaces. The page-colored halo follows the letters. |
| [The input separates](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow&at=.64#replace) | Follow the second call over the first one. Click the upper x and choose **First use**. Return with Escape twice. |
| [The written line meets the stage](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow#twice) | Scroll a few lines up and down. The working equation should stay pinned, with one sharp set of marks at coincidence. |
| [Attention changes hands](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow&at=0&hold=read.0.32#square) | The lower rail leads its sentence. The upper sentence is still readable as its emphasis recedes. |
| [Space opens](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow&at=.54#square) and [both terms arrive](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow&at=.72#square) | The x's move into the prepared space. Watch how the exponent stays with the first closing parenthesis. |

The visual question is whether there is enough time to finish reading while
the equation softens behind the sentence, especially at phone width. Check
also whether the quieter copy on the page is easy to distinguish from the
active one during a slow reversal.

## Timing and rendering

The stage has a single lower edge for both sentences. The existing page
measurements locate the natural tops of the paragraphs even after they
become sticky. The [attention projection](../../../src/experiments/math-layout/passage/flow.ts)
uses those positions to transfer emphasis continuously. It starts the rail
at the crossing, then the sentence, then the common input. It leaves
the equation still through the handoff. Only the two outer endpoints
transfer paint back to the printed statements.

The operation clocks still run for 2.4 and 1.35 seconds. During the pauses,
the [paper motion](../../../src/experiments/math-layout/passage/travel.ts)
joins those speeds smoothly across different scroll lengths. The split
retains the distribution timing. There is no extra playback loop, WebGL
layer, parsing pass or per-frame geometry measurement. The additional work
is a pair of rail strokes, color changes, text shadows and a small blur on
the moving SVG during overlap. Browser compositing cost will vary by device.

## Evidence and limits

- `npm run visual:math-layout -- --grep 'continuous rail'` checks the
  foreground, handoff, direct links, return to paper, keyboard and accessibility
  modes. The wider article selection passed 28 local Chromium checks.
  An earlier run exposed 0.62 CSS pixels of drift at the middle hold.
  Reusing the actual scroll pixel keeps the measured x within 0.08 pixels
  through 30 forward and reverse steps. Reopening the same fragment used
  the browser's header margin. The native scroll margin now matches the
  reading line, including after a resize.
- `npm run test:math-layout` passed 243 tests. Checks cover both uses,
  the attached exponent, independent passage lengths, inverse timing,
  collision clearance and inspection of a withdrawing function. The earlier
  sideways departure let adjacent glyphs meet. The adjusted split allows
  overlap with each mark's own departing copy during separation.
- `npm test` passed all 7,693 tests. The lab and repository typechecks,
  equation preservation checks and production build passed.
  The source inventory grew by one file with the
  same 68 roots. The canonical equation run captured 39 reference states.
  Existing large chunk warnings remain.
- This is one local visual candidate. The checks do not establish the
  preferred pacing, learner comprehension, physical phone performance or
  cross-browser parity.
