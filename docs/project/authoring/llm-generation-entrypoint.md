# KP LLM Generation Entrypoint

Status: canonical routing guide
Updated: 2026-09-09

## Purpose

Give an LLM the smallest sufficient contract for creating or revising KP work.
Do not load the whole project history or ask a model to invent a complete
animation object graph from prose.

## Context Loading Order

1. `../roadmap.md`
2. the active thread named by that roadmap (do not hardcode a historical thread)
3. `../principles/system-vocabulary.md`
4. the exact task source and its canonical exemplar
5. one relevant authoring contract or renderer guide
6. a brief Theseus context packet for selected executable work

For motion or choreography work, the relevant guide must include
`../principles/animation-design-diagnostic-language.md`. In particular, an LLM
must not invent curved trajectories when direct same-baseline motion is clear,
and it must reuse a registered reception motif rather than authoring a new
timing table.

Retrieve historical decisions only to answer a named provenance question.
Older experiments are evidence, not default implementation authority.

For a portable mathematical notebook, try
`npm run --silent find:math -- "Why does order matter?"`. Inspect the
requirements, source and editor. For a notebook match, run its suggested
command or supply its four arguments to `npm run --silent author:notebook --`
with the desired values and prompts. A capability describes an operation in
the editor. The generated document supplies example inputs. Respect
reference-only results and search gaps. See the [workflow](../../../README.md#author-a-math-notebook).

For an existing supported task, begin with
`supported-authoring-entrypoint-packet.md` and `npm run author:check -- --list`.
This read-only discovery/check layer lists bounded callers, preserving
their distinct schemas, diagnostics and host/publication capabilities. It does
not replace their semantic authorities or provide arbitrary generation. Use
the domain packet only after selecting the exact task.

Start each draft from that task's `--example`; preserve its required identity
syntax and pins before changing content. Run `author:check` on the actual file
and retain located diagnostics. Keep three separate claims: the source checked,
those exact bytes/revision reached a host, and that output passed its preservation
checks. A reference URL or successful check proves neither application nor
explanation quality. The [fixed-input trial](../reviews/authoring-repeatability/baseline-findings.md)
and [unchanged-input cost comparison](../reviews/authoring-repeatability/cost-comparison.md)
show why: two algebra proposals failed source IDs before testing their intended
operations; two valid fraction proposals needed a shared accessible-math repair.
These are current-agent observations, not general LLM accuracy or curriculum coverage.

The authoring-first integration direction is accepted in
`../decisions/2026-09-05-authoring-integration-priority-and-sequence.md`.
Its bounded market source/Article/preview integration is implemented; use
`authoring-round-trip-packet.md` for executable examples and exact owners.
These internal entrypoints are not universal public generation APIs. A generic state update cannot supply
verified mathematical operation or animation authority; unsupported lowering
must return a typed repair gap. Handwritten generation-shaped state fixtures
must not be reported as a live-model benchmark.

For the accepted equation/code parent–reason–return exemplars, use
`reusable-reasoning-packet.md`. It supplies complete starter JSON, a read-only
checker, exact supported edits and typed repair examples. It does not expand
either domain's semantic or generation authority.

For persistent equation passages, also read
`../principles/reasoning-passage-presentation.md`. Reuse the shared document,
rail, disclosure and native-surface owners; do not copy a demo page's theme or
recreate the accepted rail state in caller-local CSS.

For bounded integer-fraction chains, select `equation.fraction-chain` and read
`fraction-chain-authoring-packet.md`. Adjacent checked states can infer alignment,
raw addition/subtraction and reduction without hints. This is not an arbitrary
LaTeX solver or a claim that every checked numeric caller has certified paint.

For numerical 2×2 matrix column combinations, use
`matrix-column-authoring-packet.md`. The `matrix.column-combinations` checker
accepts bounded JSON factors and editorial cues, deriving results through the
existing mathematical objects. The typed-source preview reuses the accepted
column renderer. Checking alone does not apply a preview or publish an edition.
Use `author:matrix-publication --source <file.json>` for an immutable local
static reading, `--interactive` for the same accepted player with a revision-pinned
location, and `--check` to verify its exact local bytes. Both result columns and
all cues remain readable without JavaScript. Scientific notation is a repair gap.
For concise matrix and bounded algebra imports, see `concise-domain-api.md`.
Those entrypoints preserve the exact existing domain support and diagnostics.

For comparing two inputs through their difference, use
`matrix-comparison-packet.md`. It retains both mappings while relating the input
change to weighted column contributions and the output change. The accepted
cancellation case and contrasting review candidate use one fixed six-phase
TypeScript source format; this is not the matrix JSON task, a publication path,
or arbitrary comparison choreography.

For the connected input-recovery reading, use `matrix-argument-packet.md`.
This local candidate composes complete prose and native equations with optional
inspections of the existing column/comparison sources. Human reading review is
pending; it is not a promoted Article format, arbitrary solver, new choreography
or portable publication path.

For reversible polynomial/linear-system collection into matrix notation, use
`la-collection-authoring-packet.md`. The accepted bounded TypeScript source
supports two rows and two to four ordered inputs through one existing view.
Use its domain-specific validation and located repair gaps; it is not an
`author:check` task, arbitrary LA generator or Article publication path.

For repeatable row operations and authored redundant/inconsistent systems, use
`row-workbench-authoring-packet.md`. Its accepted source supports two equations,
three unknowns, exact checked operations and named annotations. The linked
equation panel is a technically accepted local inspection experiment, not a
preferred teaching presentation. It does not introduce a new authoring schema
or arbitrary elimination solver.

For the existing momentum-energy derivation assumptions, select
`mechanics.momentum-energy`. This exposes its mechanics-owned checker and
reference-only host; it does not infer new physics, edit notation or apply drafts.

For complete prose passages using the accepted mechanics equation rails, use
`equation-rail-authoring-packet.md` and `npm run author:rail`. Its selected-source
preview binds supported checked derivation includes, title and surrounding prose
without copying equation chains. This is a separate bounded Article workflow,
not an extension of `mechanics.momentum-energy` or arbitrary mathematical authoring.

For the independent scalar cancellation persistent-reader candidate, use
`scalar-cancellation-reader-packet.md`. It documents the file-based checked
source/Article workflow, shared physics-reader pipeline, supported notation
edits and repair limits. This is not yet an `author:check` task or a visually
promoted general algebra generator.

For the bounded momentum dependency-reuse exemplar, see
`../threads/2026-09-15-concept-dependency-reuse.md`. Its mechanics publication
resolves explicit versioned concept includes before Article compilation, with
a checked-in content pin. Reuse the supported views and author local motivation;
do not copy prerequisite prose or assume a general Article transclusion API,
arbitrary notation bindings, or cross-document provenance support.

For the accepted binary-probability exemplar, use `bayesian-reasoning-packet.md`.
Exact joint masses or prior/likelihoods enter the probability-owned checker,
then existing governed construction, card, readings, practice and edition paths.
This does not authorize arbitrary probability trees, geometry, or new motifs.

For bounded finite-change versus derivative comparisons, use
`calculus-change-packet.md` and task `calculus.change-propagation`. This routes
the existing expression/differentiation owner, with explicit source preview,
separate draft/displayed downloads, and selected-source immutable local editions.
Use `author:calculus-publication` with explicit `--source`, optional `--interactive`
and `--check`; editions retain the embedded source across reload. Checking alone
does not apply or export anything. Its presentation remains unaccepted; no
arbitrary calculus proof, new choreography or external publication authority is
implied.

For the accepted three-stop compound factoring/evaluation task, use
`composed-algebra-authoring-packet.md` and `equation.composed-algebra` discovery.
It accepts source-only oriented chains through existing verified operation
owners; it is not an arbitrary LaTeX deduction solver.

For the accepted four/five-state question-oriented composition, use
`reusable-algebra-intuition-packet.md` and `equation.algebra-intuition` discovery.
It adds checked distribution and optional constant-product evaluation through
the same canonical owners, plus contextual subquestions and static publication.
For independent prose readings of the pinned four-state What counts source in
the accepted document theater, use `what-counts-reader-packet.md`. Its Article
and reading registration are separate from the algebra checker; changing the
mathematics or inventing a new host is not a supported prose-only edit.
For the existing fractional-linear reader's alternative explanation and authored
stationary notes, use `fractional-equation-teaching-brief.md`, especially its
supported local revision section. Its checked save command preserves version 1;
the fractional asset still owns operations, progress and selector identity.
Explicit `author:composed-algebra-publication --source <v2.json> --interactive`
packages the existing native card with revision-pinned playback and complete
static reading. Use the accepted whole-and-parts source as the text-above
reference; checking alone does not export or apply it.

## Route The Task Before Generating

For compact versus explanatory algebra, follow
`../principles/fluent-reasoning.md`: select from teaching purpose and explicit
prerequisites, retain checked lineage/assumptions and a local finer explanation.
Fluent is not faster playback or permission to erase a surviving base.

Every new focus card needs a medium-choice justification under
`../principles/focus-card-medium-choice.md`. Explain what becomes easier to see,
track or reconstruct than with the simplest static baseline. Use its candidate
use cases as prompts, not automatic approval. Preserve text for work it does
better; a synchronized animation alone is not a teaching outcome.

For a new conceptual explanation or a repair of an unclear “why”, use
`explanation-first-worksheet.md` before selecting card stops or choreography.
Its bounded review examples separate located structural repairs from editorial
findings; `npm run test:explanation-review` retains damaged cases and harmless
paraphrases without treating structural success as evidence of comprehension.
Establish the reader's question, prerequisite meanings and inferential bridges;
then give each visual a specific teaching job. Prose, sketches and conversation
may all discover the explanation. Reuse accepted explanatory baselines for
ordinary supported variants; this is not a new runtime schema or a mandatory
extra human checkpoint for every card. Preserve the full connecting reasoning
when translating it through the canonical domain and projection owners below.

For focus-card presentation, follow `../principles/focus-card-typography.md`.
Use the canonical scaffold's inherited typography and shared plain-language
annotation helper; do not author local font/size values or scaled SVG reading
labels. Preserve native math/code renderers and their typography contracts.

For numerical simulation readouts, follow
`../principles/stable-simulation-readouts.md`: declared precision/range, stable
value slots and executable geometry checks. Compactness requires an exemplar
review before freezing size limits; do not shrink typography to meet a budget.

| Intended change | Canonical target |
| --- | --- |
| Revise learner prose or sparse semantic references | `kp.article.v1` source |
| Reuse an existing animation in new prose or a flashcard | Versioned vignette import and a new Article/projection instance |
| Propose a new semantic animation | `KpGovernedCanonicalConstructionRequest` through `src/authoring/canonical-animation-public-api.ts` |
| Propose a code transformation | Begin with the closest approved TypeScript, Python, or Scheme exemplar; use a deterministic language-owned build-time frontend and checked-in semantic evidence |
| Change how a known operation is taught | Typed pedagogical score or presentation profile |
| Change paint for one medium | Renderer adapter or theme role, preserving semantic/frame contracts |
| Change desktop/mobile composition | Projection, never Article semantics or motion truth |
| Import a verified problem or execution | Deterministic solver/interpreter trace, then governed semantic operations |

## Required Generation Sequence

For supported source-edit tasks, follow the selected domain compiler and explicit
host Apply/Compile workflow in the entrypoint packet. The sequence below applies
to governed construction requests; do not wrap every domain source in a second
universal construction schema merely to match this list.

1. Identify the canonical artifact, host, renderer, and accepted reference.
2. State the semantic source of truth and exact operation/capability pins.
3. Declare stable objects, roles, identity, correspondence, and provenance.
4. Create a `KpGovernedCanonicalConstructionRequest` using only approved
   semantic object and operation references.
5. Compile with `compileKpGovernedCanonicalConstruction` and select the
   established presentation profile for the resolved operation.
6. Repair only through `planKpGovernedConstructionRepairs`; escalate
   compiler-authority gaps instead of inventing target truth.
7. Resolve the registered canonical representation and render through its
   existing sampled-frame and host boundary. An equal asset id is not proof of
   host or presentation parity.
8. Verify semantic endpoints, direct seek/rewind, accessibility, and the
   smallest relevant visual checkpoint.

## Minimal Successful Construction

This example deliberately varies an already verified operation. The trusted
fixture supplies source authority; the caller supplies only approved semantic
references and pedagogical intent.

```ts
import {
  compileKpGovernedCanonicalConstruction,
  createKpGovernedCanonicalConstructionRequest,
  createKpGovernedFractionSplitMergeVariation
} from "./src/authoring/canonical-animation-public-api.ts";

const verifiedSource = createKpGovernedFractionSplitMergeVariation();
const request = createKpGovernedCanonicalConstructionRequest({
  ...verifiedSource.request,
  id: "request.example.fraction-key-steps.v1",
  detailLevel: "key-steps"
});

const result = compileKpGovernedCanonicalConstruction({
  request,
  authority: verifiedSource.authority
});
```

`result` is already a verified compilation. Do not pass it to
`validateKpGovernedCanonicalConstructionCompilation`; that validator accepts
the pre-compilation pair `{ request, authority }`. Call the validator only when
an editor needs an issue list before compiling. The compiler performs the same
verification and throws `KpGovernedConstructionVerificationError` on failure.

Do not copy this example by inventing object or operation ids. Resolve a
trusted authority first, then select ids it actually exposes. If no approved
operation matches the intended explanation, use
`planKpGovernedConstructionRepairs({ request, authority })` and retain the typed
gap instead of substituting a generic animation.

## The Model May Author

- prose and claims that are explicitly reviewable;
- semantic objects and source/target roles;
- references to registered operations and exact versioned packs;
- selector paths and correspondence claims when supported by provenance;
- pedagogical grouping, disclosure, focus target, and necessary context; and
- explicit uncertainty or typed gaps.

## The Model Must Not Author

- DOM, SVG paths, WebGL handles, Canvas commands, or renderer node identity;
- coordinates, measured bounds, keyframes, per-token delays, or timing tables;
- arbitrary CSS, typography, shadows, or colors as semantic truth;
- a new clock, scheduler, stage lifecycle, or lesson-local state store;
- semantic lineage inferred from equal text or glyphs;
- unverified mathematics, execution results, or causal order; or
- silent fallback to a generic fade or unrelated animation when an operation is
  unsupported.

## Failure Contract

Unknown operations, missing roles, incompatible correspondence, unavailable
capabilities, or unsupported renderer behavior produce a typed repair gap. A
repair gap names the rejected path, expected contract, available candidates,
and preservation boundary. The previous valid artifact remains active while a
draft is invalid.

## Code Animation Boundary

There is not yet a universal arbitrary-source code-animation generator. For
code work, load exactly one approved exemplar:

- TypeScript free-shipping threshold for an imperative refactor with native
  token motion;
- Python free-shipping threshold for a build-time AST/token frontend; or
- Scheme factorial for evaluator-grounded recursive S-expression motion.

The shared contracts cover syntax paint roles and exact source spans,
complete-source projection composition where applicable, causal settlement and
native ownership, and explicitly scoped exceptions. They reject unknown IDs,
invalid or incomplete ranges, forged motion authority, premature native-paint
handoff, and unavailable surface capabilities.

Those contracts do not infer semantic correspondence, choose pedagogical
beats, invent trajectories, normalize language identity, or turn an evaluator
trace into a lesson. An LLM must retain a typed gap when those facts are absent
and request a canonical exemplar plus human visual review. Do not add a new
language or transformation topology merely to exercise the shared types.

## Compatibility Note

`kp.llm-animation-draft.v1` and `.v2` are retained compatibility and research
inputs with useful migration and typed-gap evidence. They are not the public
construction target for new work. Do not import their compilers from a new
production caller. Migrate accepted inputs into the governed canonical
construction seam instead of maintaining two author/compiler artifacts.

## Generation Evaluation

Track:

- first-pass validity;
- validity after one typed repair;
- correct operation, motif, and renderer selection;
- role-binding and reference-closure errors;
- semantic endpoint and seek/rewind parity;
- silent-fallback count, which must remain zero;
- caller-specific code introduced; and
- human findings categorized as semantic, architectural, choreography,
  editorial, or purely aesthetic.

Promote a model-authored pattern only after one approved exemplar and a
structurally different second caller. Provide one accepted example and one
useful rejected/repair example for every promoted generation pattern.

## Related Guides

- `kp-animation-asset-llm-authoring-spec.md` contains the detailed animation
  asset, historical draft, and governed-operation contracts.
- `../../reviews/2026-07-26-canonical-animation-construction-guide.md` defines
  the released construction workflow and public entrypoint.
- `kp-asset-authoring-guide.md` covers human-authored asset construction.
- `../principles/kp-article-v1.md` defines Article source and vignette imports.
- `../principles/codex-collaboration-protocol.md` governs implementation and
  visual review cadence.
- `../reviews/2026-08-13-cross-language-code-animation-foundation-closeout.md`
  records the proved seams, operations, performance, and remaining generation
  gaps for the code-animation portfolio.
