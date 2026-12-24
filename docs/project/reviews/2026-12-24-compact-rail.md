# Bring the sentences closer

December 24, 2026 · [One input, two places](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow#twice) · [Previous reading](2026-12-24-continuous-rail.md)

In the Continuous view, the reader has to cross a large amount of empty
paper to get from one sentence to the next. Bring them much closer together
around the intervening equation. Keep the equation and the two sentences
distinct at the middle stop, even when the text wraps. Preserve the time
for reading, the lead of the rail over the prose, and both operation clocks.
Check the clearance of the moving copy where mobile lines wrap.

Use the existing [composition](../../../src/experiments/math-layout/course/composition.ts),
the article's KP Equation SVG and the measured scroll positions on
`passage.html`. One reversible change covers this article's spacing, its
local checks and this review. Leave other views, teaching content, shared
renderers, graph treatments and other articles alone. Compare desktop and
phone at the same middle stop. Try the length controls and reverse.
Check the lab types, unit tests, Chromium examples and Theseus workspace.
Stop for visual judgment here before considering a second example.

## Compare the spacing

Open the middle stop with [Regular](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow#twice),
[Short](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow&distance-0=Short&distance-1=Short#twice)
or [Generous](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow&distance-0=Generous&distance-1=Generous#twice).
Regular is the new default in Continuous. Generous reproduces the former
default spacing. The two selectors under **Reading** still work independently.
The article opens in Behind text when no stage is specified.

At that stop, measure from the bottom of the first paragraph to the top of
the next one. This includes the equation. The figures below are rounded CSS
pixels from local Chromium captures with the full explanation visible.

| Viewport | Previous default | New default | Reduction |
| --- | ---: | ---: | ---: |
| 980 × 880 | 556 | 190 | 66% |
| 375 × 755 | 464 | 176 | 62% |

Press **Play** from [the first line](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow#composition).
Pause [during the split](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow&at=.6#replace)
and drag a little in each direction. The second copy should clear the last
line of type. At the [handoff](http://127.0.0.1:8217/experiments/math-layout/passage.html?stage=flow&at=0&hold=read.0.32#square),
look for a steady middle equation while the next sentence brightens.
The judgment is whether it feels comfortable to scrub through both steps
with less travel, especially at phone width.

## What changed

The first spacing trial put the rising copy into the last line of text
on a phone. Starting the operation later changed the point at which the
equation softened behind the sentence. The current version keeps the
crossing and redistributes the shorter scroll distance within the operation.
The page moves most while the sentence clears. Each substitution still
has its original duration, 2.4 seconds for the split and 1.35 for the sums.
There is less finger or wheel travel for the same motion.

The article builds the compact scroll positions once per layout using the
existing measurements. The local corridor has 39 additional intermediate
positions per compact step. Manual movement, playback and links use the
same positions in either direction. The input stays emphasized according to
the substitution. Nearby printed ink steps aside a little earlier to leave
one legible equation. This adds no per-frame layout reads.

## Evidence

- `npm run visual:math-layout -- --grep 'continuous rail'` checks the
  sentence gap, clearance during the split, reversible handoff, foreground
  text and printed stops. The handoff check samples the distance from
  sentence entry to the last statement proportionally so the same checks
  apply at both lengths. The wider article selection passed 29 checks.
- `npm run test:math-layout` passed 244 tests, including seeking between
  compact and generous lengths without changing the operation or emphasis,
  the inverse playback clock, and manual takeover in both directions.
- The lab and repository typechecks and all 7,694 repository tests passed.
  The production build passed with existing large chunk warnings. The captures
  cover desktop and narrow Chromium viewports. Physical phone performance
  and other browsers remain unverified.
