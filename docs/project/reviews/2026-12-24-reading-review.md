# One input, two places

December 24, 2026 · [Open the article](http://127.0.0.1:8217/experiments/math-layout/passage.html) · [All comparisons](http://127.0.0.1:8217/experiments/math-layout/passage.html#comparisons) · [Approved scope](../2026-12-24-prose-and-stage.md)

## A short first reading

1. **Read the opening and drag the rail.** The cue crosses the stage before
   the input moves. Reverse as the two copies separate. One written equation
   remains where it was, and the working equation travels. Can you tell which
   copy belongs to the page and which copies count in the algebra?
2. [Pause inside the first move](http://127.0.0.1:8217/experiments/math-layout/passage.html?at=.64#replace).
   Click the upper moving x, or choose **Inspect** and **x · second use**.
   Open **Definition of f**. The t *after the plus* should be marked.
   Press Escape twice. The same x is outlined at the same instant. Try
   **First use** from each copy. Both lead back to the original input.
3. [Read the list](http://127.0.0.1:8217/experiments/math-layout/passage.html?motion=paper#composition)
   or [open the comparison](http://127.0.0.1:8217/experiments/math-layout/passage.html?edition=compare#check).
   At x = 2 the inner result is 3. Squaring the whole sum (x + 1) gives 9.
   Add 3 to get 12. Reversing the functions gives 7. Follow **Add one**, **Square**
   and **Return** through the plots and code. Only the right side should move
   on a wide display. The phone stacks the two readings.
4. [Edit the example](http://127.0.0.1:8217/experiments/math-layout/passage.html?edit=1#check).
   Choose **Try −3 with factors**, **Apply to the article**, then **Multiply**.
   Watch which −2 supplies the two factors and which survives for addition.
   **Change the prerequisite** and apply again. The multiplication step goes
   away. The values −3 → −2 → 4 → 2, the plots and the question still agree.

**My reading.** The best test of the design is the return from the second
x. Its origin is shared, its job is distinct and its place can be recovered.
That gives a concrete reason to keep semantic identity separate from position.
I would keep the definitions, plots and complete listing on the page.
A moving guide can answer “where did that number go?” while the paper still
answers “what calculation am I doing?” I would test the rail with a new reader
before adopting it. On a tall screen the long stretches of open space may look
like an invitation to scroll past the action.

## Decisions worth seeing

| Try in the lab | What to look for |
| --- | --- |
| [Brief](http://127.0.0.1:8217/experiments/math-layout/passage.html?detail=brief#replace) and [longer travel](http://127.0.0.1:8217/experiments/math-layout/passage.html?distance-0=Generous&distance-1=Short&at=.42#replace) | Open **Reading**. Change the two distances and the play rate independently. The underlying moves take 2.4 s and 1.35 s at normal speed. Jump to [the nested reason](http://127.0.0.1:8217/experiments/math-layout/passage.html#power), then return twice. |
| [Containment](http://127.0.0.1:8217/experiments/math-layout/course.html?view=enclose&input=nested) and [optical size](http://127.0.0.1:8217/experiments/math-layout/course.html?view=optical&at=640) | I prefer the middle curve at full size for a single x. With three nested calls the rightmost version gives the levels more separation. Try a fraction and **Release** before choosing. Then compare the x that was drawn for a small size with the scaled version. |
| [Tug an index](http://127.0.0.1:8217/experiments/math-layout/course.html?view=tug&at=450) and [lift a base](http://127.0.0.1:8217/experiments/math-layout/course.html?view=depth&case=root&at=870) | Try **Pull by hand** and **Still outline** on j. The other problem stays still. In the radical, select **Power base** and **Lift just the base**. My preference is an optional lift for scope. At steep angles marks can obscure each other. The flat equation remains available. |
| [Change a parent](http://127.0.0.1:8217/experiments/math-layout/course.html?view=transfer&at=520) and [hold a gap](http://127.0.0.1:8217/experiments/math-layout/course.html?view=spacing&at=490) | Scroll the two panes independently and reverse. Follow the factor into a numerator under a root. Check the neighboring script as its reserved space closes. A moving overlay can keep one owner while the source and destination reflow. |
| [Integral match](http://127.0.0.1:8217/experiments/math-layout/course.html?view=tables&at=315), [two books](http://127.0.0.1:8217/experiments/math-layout/course.html?view=books&edition=integrals.1&role=linear&show=reason) and [teacher choices](http://127.0.0.1:8217/experiments/math-layout/course.html?view=teaching) | Change 2x + 3 to 2x + 2. Which term disappears from the work? Try a question, follow a common reason across editions, or switch the mechanics reading between assumed skills. The example model response was assembled locally and validated. No model was called. |

## What the measurements support

- **Spacing is part of the movement.** In [the fraction](http://127.0.0.1:8217/experiments/math-layout/course.html?view=clearance&case=same&at=500)
  the worst signed gap over 1,001 positions went from −0.405 to +0.101 em.
  Four stacked fractions left 0.118 em where a fixed delay gave −0.043 em.
  The [paint check](../../../tests/math-layout-release.browser.spec.ts) also
  distinguishes an actual crossing from overlapping bounds. For 2,704 italic
  pairs the display raster check went from 62 unintended contacts to zero.
  Explicit `\,` now survives the notation tokenizer and layout as space on
  a join, without introducing a mathematical operand.
- **Display quality still needs judgment.** In the [same-input sheet](http://127.0.0.1:8217/experiments/math-layout/course.html?view=same-input&set=all&px=27)
  compare 80 expressions at equal sizes, inline and displayed. The double
  integral's depth with its limits went from 1.061 to 0.901 em. KaTeX gave
  about 0.91 and MathJax 0.90. This is one comparison. Regular adds a
  0.016 em stroke. Extended angles stop at 6 em. Font-only mode identifies
  the unsupported angle in two of the 16 stress cases.
  Of 246 base families, 186 have both smaller drawings and only 21 share the
  same path commands. Interpolation is registered for x, o and 2. Raster
  changes in openings or pieces flagged 203 families at 9 px and 22 at 27 px.
  These counts identify places to inspect. They cannot establish legibility.
- **Direct rewind works without reading each token back from the DOM.**
  The [28 exchanges](http://127.0.0.1:8217/experiments/math-layout/course.html?view=rewind&step=23500&mode=prepared)
  used identical SVG writes and zero observed geometry reads during seeks for
  prepared data, retained layouts and a browser control after setup. Only the
  browser control repeated its 436 position reads at a new size. The article
  still measures paragraphs and stage bounds on reflow. A pointer pick reads
  an outer transform. A moving panel needs its own current position.
- **Reuse depends on what is synchronized.** In [the table](http://127.0.0.1:8217/experiments/math-layout/course.html?view=reuse&scope=row&at=500)
  256 cells shared six position calculations at the same time, and needed
  all 256 at distinct times. Animating just one cell touched eight marks.
  One [whole SVG symbol](http://127.0.0.1:8217/experiments/math-layout/course.html?view=use&at=500)
  cut writes across 64 synchronized copies from 10,048 to 157 over five seeks.
  Per-glyph references cost more paint in that trial. Keep independent
  surfaces when [a lens, frozen record or replay](http://127.0.0.1:8217/experiments/math-layout/course.html?view=scales&at=320) can diverge.
  [Traces, timings and retained controls](2026-12-24-sharing-and-rewind.md)
  show a startup saving. They do not establish faster frames.

## Limits and restoration

The [teacher source](2026-12-24-changing-the-example.md) accepts ten integer
inputs and two assumptions about squaring. Editing those fields required no
layout or timing changes. Building the variant required an authored step for
the two factors. Only [2](http://127.0.0.1:8217/experiments/math-layout/passage.html)
and [−3 with factors](http://127.0.0.1:8217/experiments/math-layout/signed.html)
are prebuilt without script. Custom inputs and in-place feedback need
JavaScript. The [object inventory](http://127.0.0.1:8217/experiments/math-layout/course.html?view=objects&id=fourier.four&role=turn)
has 25 entries. The bounded LaTeX reader preserves an [ambiguous call](http://127.0.0.1:8217/experiments/math-layout/course.html?view=macros&case=open)
until a declaration resolves it. Incompatible [block partitions](http://127.0.0.1:8217/experiments/math-layout/course.html?view=matrix)
and unsupported motions need explicit repairs. The cost shock in [the market comparison](http://127.0.0.1:8217/experiments/math-layout/course.html?view=shock&at=450)
leaves monopolistic competition undetermined without more assumptions.
The 256-cell benchmark preserves the old transition in which a coefficient
can cross its base. Judge the optical movement in its own comparison.

Open a clean article URL to restore the original reading. The [original
substitution](http://127.0.0.1:8217/experiments/math-layout/course.html?view=substitute&order=fg&at=0),
[earlier type sheet](http://127.0.0.1:8217/experiments/math-layout/?set=operators)
and [original limit placement](http://127.0.0.1:8217/experiments/math-layout/course.html?view=same-input&set=operators&limits=original&px=42&guides=1)
remain directly available. Presentation trials have independent commits with
their checks. Restore the affected treatment and test together, retaining
source identity, timing contracts and unrelated reader work. The lab index
is `15cc3a519` and the desktop comparison adjustment is `2ffbae64c`. The
development toolbar ownership correction (`2f5cdee91`) and its shared reader
check (`a98d7849c`) are independent of the article.

## Reproducing the evidence

If needed, start `npm run dev:math-layout -- --host 127.0.0.1 --port 8217 --strictPort`.
The [index test](../../../tests/math-layout-review.browser.spec.ts) opened
all 66 destinations and checked the keyboard path. In Chromium 149.0.7827.55
the built article and index requested 30 files totaling **228,369 gzip bytes**
including the live editor support. This sums locally compressed
files and excludes headers. Neither KaTeX nor MathJax was fetched. The isolated
rewind example now measures **25,412** prepared and **188,363** retained
gzip bytes. The earlier three-run report predates additions to shared lab
chunks. Those measurements describe a small fixed example. The interactive
article still ships tools to change the mathematics.

- `npm run test:math-layout` passed 236 tests. `npm run visual:math-layout`
  built the lab and passed 157 Chromium cases, including reversal, input
  selection, print, reduced motion, reflow, return and the final desktop
  comparison. `npm run typecheck:math-layout` and `npm run typecheck` passed.
  `npm test` passed 7,686 including the lab unit tests. The exact reachability
  snapshot was regenerated for the new validator caller.
- `npm run build:bundle`, architecture, reader budgets, equation preservation
  and production isolation passed. All 17 development and 13 production reader
  cases passed. The release manifest retained nine entries. The production
  check caught existing development styles in the reader. Moving them to the
  toolbar removed 549 bytes with identical desktop and phone menu captures.
  Large chunk warnings remain. Of the changes since `ac94cfe7b`, the lab
  directory accounts for 9,983 added lines across 168 files excluding generated
  pairs, plus 4,701 added lines across 67 lab test files.
- `theseus workspace validate` passed. The separate generic
  `theseus plan checks standard` still reports the [prior](2026-12-24-math-authoring-review.md#costs-and-checks)
  53 files, 10 functions and 203 import findings. It remains **failing**.
  A local scan of the 141 touched TypeScript files under `src` found a maximum
  of 342 lines per file and 167 per function, with no relative static imports
  outside `src`. No ceilings changed. See the [run](../../theseus/nodes/run-contracts/run-contract.kp.prose-and-stage.json)
  and [verification record](../../theseus/nodes/tasks/task.kp.prose-and-stage.json).

**Review boundary.** These are local candidates. No production renderer
changed, no browser cohort was certified and no learning benefit was measured.
After a visual decision, the strongest next test would be the supply shift
or [a code trace](http://127.0.0.1:8217/experiments/math-layout/course.html?view=code&case=heap)
where the stable record matters as much as the motion.
