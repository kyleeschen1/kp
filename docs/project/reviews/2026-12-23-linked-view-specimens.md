# One change seen several ways

[Eight-hour proposal](../2026-12-23-math-layout-overnight.md) · [Reference tables](2026-12-23-reference-tables.md) · [Original discussion](2026-12-23-math-layout-lab.md#from-math-layout-to-connected-explanations)

These are **specimens for development**, written before implementation.
[Case 01](http://127.0.0.1:8217/experiments/math-layout/#distribution)
at `e5b9a9a96` is the accepted visual reference. All new treatments need
their own judgment. Read each specimen as an interaction someone should
be able to try, together with an observation that could show it is wrong.

## A graph that knows when to stay still

Keep the original equation in the middle of the page. Put its graph and a
short table beside it. On a phone keep the expression and selected value
in view, with the other readings a tap away. Use $b$ as the horizontal
variable. Give the learner the settings $a=4,\ c=3,\ d=1,\ z=-2$.
Scalars are real and $d\ne-1$.

$$
y=\frac{a(b+c)}{d+1}+z
\quad\longrightarrow\quad
y=\frac{ab+ac}{d+1}+z.
$$

**Ask before playing.** Will the point at $b=0$ move?

| Moment | Equation | Graph | Table and selection |
| --- | --- | --- | --- |
| Read | $a$ multiplies the sum. | Draw $y=2b+4$ with fixed axes. | Choose the row $b=0$. The matching point is $(0,4)$. |
| Distribute | Use Restore → Distribute from the accepted case. | Leave the entire line and selected point still. | All values stay put. Both products refer to the same $a$. |
| Pause | At 0.91 on the original slider the second $a$ is in transit. | Keep evaluating the valid expression. | Explain which product is receiving the factor. The partial drawing is never an input to evaluation. |
| Change the input | Keep the expanded form. Move $c$ from 3 to 5. | At $c=4$ the line is $2b+6$. At $c=5$ it is $2b+8$. | Track the same row through 4, 6, 8. The coefficient of $b$ stays 2. |
| Go back | Restore $c=3$, then reverse distribution. | The line returns, then holds. | Return to the selected row. A direct seek to the same state agrees. |

| $b$ | Original | Distributed | $c=4$ | $c=5$ | Final change |
| ---: | ---: | ---: | ---: | ---: | ---: |
| $-1$ | 2 | 2 | 4 | 6 | $+4$ |
| $0$ | 4 | 4 | 6 | 8 | $+4$ |
| $2$ | 8 | 8 | 10 | 12 | $+4$ |

The equality follows from distribution with the same valid denominator.
The three rows are witnesses. They cannot establish the identity. The
second change is $a\,\Delta c/(d+1)$, independent of $b$. Set $a=0$
for a surprise. Changing $c$ can also leave every output still. Setting
$d=-1$ must withdraw the numerical claim and explain why.

Build one opt-in comparison around the [existing bindings](../../../src/experiments/math-layout/distribution.ts)
and [sampled motion](../../../src/experiments/math-layout/slot-motion.ts).
Bind the outer equation and parameter values explicitly. Keep the accepted
slider range and the parameter separate. Freeze the parameters when
scrubbing notation. Hold the notation when changing a parameter.
During the temporary vacancy the graph may show the last complete equation
only if labeled. The launch view starts at Restore.

A useful fourth view is the layout itself. Show the source and destination
slots, baseline, fraction midpoint, local axes and where the selected mark
is *now*. A small tree can show what contains it. Turn off the guides and
verify identical poses. This answers the author's early question about
how a mark can be deeply nested and still move freely.

### What an author should supply once

Start from a typed construction. If an input comes from TeX, MathML or
another authoring tool, keep source spans, assumptions and unresolved
choices at that boundary. Compare the two known inputs only where their
meanings are resolved. Do not reparse rendered strings to recover the
common factor, or ask a graph to recognize the equation from its shape.
The comparison engines still parse their own TeX.

| Author's fact | Readers of that fact | What must stay out of the fact |
| --- | --- | --- |
| $b$ is the independent variable and the other symbols have stated values and units. | Axis label, evaluation table, parameter settings, explanatory text | Pixel position, display order or color |
| The common factor has two target occurrences in a checked step. | Both $a$ marks, the explanation, the cloze answer and a reverse link | Guessing by position or matching letters |
| The row at $b=0$ refers to one sample. | Table row, graph point and numerical substitution | A second mutable value in another panel |
| The author asks about the second product. | One linked selection, explanation and prompt | A hard-coded duration or forced move in every view |

A notation macro may open a declared shorthand and fold it back with
the same referent. A distribution step needs the rule and its bindings.
A changed parameter creates another evaluation. A partial animation
frame is a drawing. Test that a change in one category cannot slip
silently into another. A useful authoring result reports exactly which
parts of a changed example still needed human placement or annotation.

### Reading a formula without a typesetter

In [the input study](http://127.0.0.1:8217/experiments/math-layout/night.html?view=latex-input),
choose **a in ab** and **a in ac**. Both locate the same source character.
**Build a(b + c) directly** uses the typed construction with its own provenance.
Select **Function or product?** and open **Lesson vocabulary**. Changing
the declaration changes the interpretation without changing the text.
This is a lab convention for elementary algebra. Ordinary callers keep
their own policies for names and unknown syntax.

The [bounded reader](../../../src/experiments/math-layout/latex/written.ts)
uses KP's tokenizer with extra separators enabled. It reads the input
once. One projection preserves written groups, scripts and positions.
[Elaboration](../../../src/experiments/math-layout/latex/meaning.ts)
refers to declared objects directly. A sum binds its index in its body.
Subscript intent, symbolic exponents, a general indexed root, or a
vacated layout slot can remain symbolic. A rectangular matrix of resolved
scalars produces a typed matrix. Only an exact
[checked distribution](../../../src/experiments/math-layout/latex/rewrite.ts)
with the specified outer equation enters the existing motion path.
Explicit multiplication is readable even where the layout has no spacing
treatment for its sign. Unknown commands give located repairs.

| Check | Observed boundary |
| --- | --- |
| `npm run test:math-layout` | All 12 original TeX inputs round-trip, with equal geometry in both styles for 11. The remaining tall matrix hits the intended bracket limit in both routes. Three additional slot states also round-trip. |
| `npm run visual:math-layout` | The import view and direct construction share sampled glyph poses. On the development route the parser study requests neither reference engine. A failed draft leaves the preceding preview intact and stale offsets cannot select changed text. |
| Scope of independence | Parsing, scalar construction, source links and rule verification use KP code. The [geometry](../../../src/experiments/math-layout/layout.ts) imports KaTeX font metrics. Default [SVG text](../../../src/experiments/math-layout/ink.ts) still uses those fonts and the associated CSS. Two [prepared inputs](2026-12-24-math-layout-measurements.md#can-a-prepared-fraction-run-without-katex) use independently measured KP Mono glyphs, built-in MathML and selectable LaTeX. |
| Before removing KaTeX | Choose and measure an independent math font, verify scripts, joins and extensible delimiters, supply structured accessible math and copyable notation. The input study has text labels. The original [comparison sheet](../../../src/experiments/math-layout/references.ts) still gets MathML from KaTeX and retains both independent references. Production native composition is unchanged. |

## One clock and several readings

| Comparison | What is shared | What must remain independent | A decisive test |
| --- | --- | --- | --- |
| Same transformation in several views | Revision, parameters, occurrences, transformation and semantic moment | Each view's marks, coordinate system, bounds and focus affordance | Select the point, move to the corresponding row, rewind from the formula. The point stays selected. |
| Same object at different instants | Object, compatible revisions and an explicit correspondence | A pinned source snapshot and the live destination | Reverse the destination. The pinned snapshot and its return point stay put. |
| Two explanations in different orders | Contribution or checkpoint IDs | Durations, intervening steps, annotations and each author's reading order | Compare a dot product with an outer product at the same $(i,k,j)$. Do not equate their percentages. |
| Same shock across models | Event and units, where comparable | Each model's choices, consequences and assumptions | Play a cost increase once. Show exactly which market cells lack enough information. |
| Same geometry through two renderers | Prepared placement and pose samples | Paint, clipping, font rasterization and picking | Feed identical samples to each. Compare baselines, anchors and hit targets separately from pixel appearance. |

For synchronized views use one [playback clock](../../../src/reader/runtime/timeline-playback-clock.ts)
per live comparison, with pure sampling by each participant. A pinned
snapshot needs no clock. Synchronize unequal explanations at named events.
Where an event has no counterpart, let the other view hold and say why.
Handle an edit or scrub from any linked view once. Prevent update loops.
A hidden view can reconstruct the current state directly on return.

Keep four identifiers apart. One real variable can have several occurrences
in a revision. The same occurrence can be drawn in two places at once.
A glyph outline may serve all those drawings. Moving a drawing, leaving
a copy in place, and creating a new occurrence by algebra have different
meanings. Record which operation happened, including introductions,
retirements, many-to-one combinations and changes of role.

Use the [scene protocol](../../../src/semantic/semantic-scene-protocol.ts),
[view correspondences](../../../src/tutorial/cross-view-correspondence.ts),
[attention plans](../../../src/tutorial/cross-view-attention.ts) and
[reader focus](../../../src/reader/runtime/semantic-focus.ts) where their
contracts fit. A correspondence member has one identity owner. Model
overlapping roles with relationships or groups. A glyph's parent alone
cannot answer every question about membership. Keep focus separate from
visibility and from a reference to a past or possible state.

**Return address to test.** Record the exact revision, object, occurrence,
view, step, local progress, parameters, selection and reading position.
Open a second explanation, then a definition. Unwind twice. Restore the
keyboard target and leave playback paused. A stale revision or ambiguous
target should surface a located gap. A close spelling is insufficient.

## A whole factor and three identical letters

$$
\frac{x}{q}(x+c)\longrightarrow\frac{x}{q}\,x+\frac{x}{q}\,c,\qquad q\ne0.
$$

| Point at | Where it came from | Where it goes on reversal |
| --- | --- | --- |
| First numerator $x$ | The numerator of the common factor | Shared source numerator |
| $x$ beside the first fraction | The first addend inside the sum | Back inside the parentheses |
| Second numerator $x$ | The same numerator as the first | Shared source numerator |
| Either $q$ | The denominator of the same factor | Shared source denominator |
| Either bar | The visual rule for its own quotient | Single source rule, with one visual owner at reunion |

Select a whole fraction, then a child, then the other child with the
same origin. Keep the bar, numerator and denominator together during
travel. The [distribution check](../../../src/semantic/structured-expression-rewrite.ts)
verifies corresponding ordered subtrees. Require explicit child
bindings inside them. Swap the addend and numerator identifiers while
leaving every printed letter unchanged. The binding check must reject it.
Use the [two-thirds fixture](../../../src/semantic/fraction-fan-out-fixture.ts)
as a control and consult [existing grouped motion](../../../src/rendering/fraction-distribution-coherent-motion.ts).
A reverse scrub retraces paint. A claim of reverse factoring needs its
own mathematical check.

For a separate, smaller interaction, pause the original fraction over
the plus. Ask which product each $a$ belongs to and why both are there.
Switch between the two occurrences without changing time. If both hit
areas overlap, expose both choices. Never select the invisible copy.
Compare the [older inspector](2026-09-29-symbolic-inspection-exemplar.md)
before adding controls. Its inspection UI is still a separate review.

## The product that answers four questions

Use an explicit two by three times three by three product. Indices below
start at one. The [matrix product](../../../src/math/matrix-product.ts)
uses zero-based indices and already preserves zero contributions.

$$
A=\begin{bmatrix}1&0&2\\-1&3&1\end{bmatrix},\quad
B=\begin{bmatrix}1&2&0\\0&1&2\\4&0&-1\end{bmatrix},\quad
AB=\begin{bmatrix}9&2&-2\\3&1&5\end{bmatrix}.
$$

Try the product as two compatible panels and one selected sum. If the
third row exceeds the lab's fixed brackets, retain the explicit gap.
A native static matrix or an ordinary labeled grid can be an explicitly
identified reference. Neither proves the missing bracket works.

| Question | What to show at the same time | What to try |
| --- | --- | --- |
| What produces $c_{22}$? | Row 2 of $A$, column 2 of $B$, the dot product and $c_{22}$ | Follow $(-1)2+3\cdot1+1\cdot0=1$. The last term still belongs. |
| Where does $a_{23}$ matter? | All three matrices, the affected terms and a difference row | Raise $a_{23}$ by 2. Row 2 goes from $[3,1,5]$ to $[11,1,3]$. Row 1 stays fixed. |
| What if we add whole layers? | $T_{ikj}=A_{ik}B_{kj}$, a stack of three outer products, and the same selected dot product | Fix $k=3$ for a layer. Fix $i=j=2$ for a column through the stack. Both include $T_{232}=0$. |
| Can we change granularity? | The same entries as a matrix, column strips, rows, then conformable blocks | Split the shared dimension after $k=2$. Expand just the last block. Restore $a_{23}$ selected. Moving from row groups to column groups leaves $A$ unchanged. Transposition is a separate operation. |

An especially informative comparison is to replace $B_{32}=0$ by $1$
*before* repeating the edit to $A$. The middle difference becomes 2.
The dependency was present in both cases. The numerical effect changed.

| After changing $a_{23}$ | Contributing pair for $k=3$ | Dependence in the formula | Numerical difference |
| --- | --- | --- | ---: |
| $c_{12}$ | $a_{13}b_{32}$ | Outside the changed row | 0 |
| $c_{21}$ | $a_{23}b_{31}$ | Uses the edited entry | 8 |
| $c_{22}$ | $a_{23}b_{32}$ | Uses it with zero weight | 0 |
| $c_{23}$ | $a_{23}b_{33}$ | Uses it with negative weight | $-2$ |

Try the stack first with flat slices. A separate depth experiment may
turn the box with CSS perspective. If a real 3D camera is useful, compare
WebGL geometry with projected, upright labels. Keep a flat reading, check
occlusion and picking after a camera turn, and release resources when
hidden or disposed. Decide whether depth makes the two summations easier
to see.

## Move the label or keep a second reading

Take $P=(1,2)$ and $Q=(4,6)$. The horizontal and vertical changes are
3 and 4. Keep the graph, slope fraction and distance radical on screen.

| Action | Required consequence | Deliberate failure to catch |
| --- | --- | --- |
| Send $\Delta y$ from the triangle into the numerator | The source label vacates its place. The leg remains. | A second painted label at the origin |
| Keep the diagram annotated while building distance | A second view of the same signed difference appears in the squared term. | Claiming that the underlying quantity was duplicated |
| Swap $P$ and $Q$ | Both signs reverse. Slope $4/3$ and distance 5 survive. | Losing a sign through use of unsigned screen lengths |
| Move $Q$ to $(1,6)$ | $\Delta x=0$. Distance is 4 and slope is undefined. | Showing a finite slope, stale marker or fabricated line |
| Coincide the points | Distance is 0. Slope remains undefined. | A direction arrow with no direction or invalid coordinates |
| Resize halfway and reverse | Recalculate the changed container mapping once. Return to the correct label. | A jump caused by interpreting local coordinates as screen coordinates |

A diagram variant uses $A\xrightarrow{f}B\xrightarrow{h}D$ and
$A\xrightarrow{g}C\xrightarrow{k}D$. Use $f(t)=2t$, $h(t)=t+2$,
$g(t)=t+1$, $k(t)=2t$ on the reals. Both paths give $2t+2$.
Rearrange a square into a diamond while labels stay upright. Open $f$
into its definition beside the arrow. Change $k$ to $3t$. The drawing
still connects, but the paths disagree in general. A test at $t=-1$
alone would miss the difference.

## What the layout must survive

In the [comparison sheet](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#slot),
keep KP, KaTeX and MathJax as independent readings of the same fixtures.
Only KP currently animates. The right column gives additional tests.
A sequence of differently shaped specimens does not imply an algebraic
equality.

| Original case | Intervention | Observe or measure |
| --- | --- | --- |
| 01 Reserved space | Lift the numerator, distribute in the margin, return it and release the slot separately. Also insert a term into an equation from the side. | No early collapse. Rule thickness and baseline survive. Space follows the chosen phase. |
| 02 Indexed radical | Grow the radicand horizontally, then vertically from $x$ to $x^2+y^2$ to $(x^2+y^2)/z$. Repeat with an index. | Roof reaches its corner, hook retains proportions, index clears the stem. Report any shape change. |
| 03 Slanted bases | Exchange a superscript and subscript around $f$. | Italic overhang, script clearance, baseline and ink bounds |
| 04 Nested fractions | Enclose a taller fraction while the outer power remains attached. | The fences cover both extremes. The exponent still belongs to the whole group. |
| 05 Two kinds of minus | Reveal negative terms inside and outside parentheses. | Unary and binary roles get the right spacing even when the neighboring token changes. |
| 06 Limits | Switch display and inline. Expand one finite sum. | Limits keep their binding. The display change and the expansion are distinct. |
| 07 Unequal cells | Raise the tallest cell and then remove it. | Shared row and column sizes change only when the constraint changes. |
| 08 Repeated factors | Follow the two $S$ occurrences in the growth ratio individually. | Equal text has separate histories. Cancel a factor only under its nonzero condition. |
| 09 Nested roots | Open the inner root while the outer roof follows. | No gap between corner and roof or confusion about scope |
| 10 Deep scripts | Move between expanded and compact script towers. | Minimum size, baseline and legibility at phone width |
| 11 Continued fraction | Unroll one level and close it in reverse. | Each bar keeps its own children and neighbors. |
| 12 Tall brackets | Grow from two to three rows. Compare fixed glyphs with assembled ends and repeatable extenders. | Retain the original unsupported fixture. Test joins, caps and central alignment separately in the opt-in variant. |

For letters, numbers and fixed symbols, preserve shape with retained
transforms. Extend rules and arrow shafts along their length. Keep
arrowheads independent. Compare discrete font size changes with an
explicitly drawn radical only in an isolated test. A frame that writes
a new path belongs in a separate measurement from a transforms-only
sample. This also applies to braces, enclosures and curved connectors.
No silent substitutions.

## Beyond equations

| Object | Prepared states and intervention | Witness |
| --- | --- | --- |
| Unequal table | Rows `A / 2 / x`, `B / 100 / (a+b)/c`, `Longer row / 7 / y²`. Insert a column, lift B, reserve then close its row, restore and transpose. | Keep the nested fraction together. Check identity, shared row heights, decimal or text alignment where declared, and where the baseline lands. |
| JavaScript expression | Extract `price * quantity` from `const total = price * quantity + shipping;` into `const subtotal = price * quantity;` above `const total = subtotal + shipping;`. | Keep original operands, multiplication and trailing addition. Give the declaration and use of the new name distinct identities. Change the wrapping width. Use pure numeric inputs with no shadowing or side effects. |
| Cyclic network | Six nodes, a cycle and two branches. Move layered → radial. Add one node, remove an edge, reverse. Reuse a projected expression as one node label. | Derive endpoint attachments from both current poses. Keep endpoints on the indicated boundaries, arrowheads proportional and labels legible. Report routing failures separately. |
| Document | Put the moving fraction between two paragraphs. Also place a short item in a line of prose. Try growth, shrink and a narrow container. | Compare holding maximum extent with changing outer size at a settled boundary. Record displacement of the next paragraph, overflow, wrapping and hit locations. |
| Cross-view extraction | Lift a table cell into an annotation, a code operand into a node, or a premise out of a derivation. | Preserve the original context and local return position. A reserved slot has a lifetime. Ordinary spacing can remain a computed gap. |

### A fair comparison

Use the same unequal table for two implementations. Give CSS Grid and
FLIP the same semantic IDs, fonts, timings and final arrangements. Batch
first and last measurements, then move with transforms. Let KP compute
the same endpoints with its own metrics. Compare identical operations,
including the vacancy, reparenting and actual resize. A partial baseline
cannot establish a winner.

| Probe | What to collect for each path |
| --- | --- |
| Geometry before paint | Intrinsic width, ascent, descent, layout and ink bounds, parent, local-to-scene mapping, anchors, held slots, natural and current positions. Query a hypothetical insertion before committing it. |
| Prepared playback | Disable parsing, typesetting, endpoint layout and geometry reads on the instrumented playback path. Compare repeated direct seeks, interrupted forward play, reverse and a second transition. Keep setup and a real resize separate. |
| Resources | Count changed IDs and fields, stable instances, insertions, retirements, live resources, allocations observed, retained layers and disposal. Include the cost of hit testing. |
| Browser | Compare cold setup, warm replay and interactive relayout. Record environment, sample count and frame-time distribution. Trace browser layout and paint before making browser-wide claims. |
| Delivery | Measure compressed and uncompressed player, prepared lesson data, fonts and relayout dependencies separately. Exclude reference engines only if the measured entry actually omits them. |
| Author effort | Record hand-placed points, unverified bindings, special cases, files touched and whether a changed fixture needs new choreography. Try a different parameter value or label length. |

A useful diagnostic frame shows the smallest box containing the sampled
states and identifies any ink that leaves it. A finite sample gives a
lower bound on required space. Include curve extrema or report that
limitation. Try a proposed attachment tolerance of 0.5 CSS px against
the intended anchor after mapping, and retain the existing endpoint
tests. Human review still decides readability and whether owning more
layout earns the maintenance cost. Consider compact buffers or WASM
only after measuring a bottleneck.
