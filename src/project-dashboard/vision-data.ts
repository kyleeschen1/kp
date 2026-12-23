import type { ProjectVision } from "./vision-model.ts";

// Review with the roadmap at a milestone handoff or pivot; append the reason for
// changes. Task progress belongs to Theseus, not this source-linked horizon map.
export const projectVision: ProjectVision = {
  directionId: "authoring-expert-attention-v1",
  commitment: {
    id: "kp-one-point",
    title: "One percentage point",
    approval: "approved",
    contractId: "run-contract.kp.one-point-20261223",
    finish: "Review one scroll reading where the same growth comparison drives the graph, algebra, return and counterfactual.",
    source: { label: "One percentage point", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
  },
  uncertainty: "A working return and correct mathematics can support learning. Whether learners recognize a structure later without cues requires separate evidence.",
  nextJudgment: "Can a reader explain unaided why a constant percentage lead can coincide with a growing dollar gap?",
  progression: [
    { title: "Create and revise", outcome: "Authors develop exceptional explanations and attention choreography through a responsive workflow." },
    { title: "Adapt and interpret", outcome: "Learners customize an explanation and show what they understand with context intact." },
    { title: "Practice and retrieve", outcome: "Connected problems, feedback and flashcards develop the same instructional distinctions." },
    { title: "Grow the library", outcome: "Authors and AI assistants can recombine carefully crafted passages into journeys across disciplines." }
  ],
  reviewedOn: "2026-12-23",
  northStar: "Expand the range of mathematical thought in which a person can fluently participate.",
  productProof: "Teach applied mathematics from high school through undergraduate study. Guide the eye across symbols and graphs. Let readers point back to the same moment, recover their question after a detour and recognize the idea elsewhere without cues.",
  productSource: { label: "Educational charter and first-year priorities", href: "docs/project/strategy.md" },
  areas: [
    {
      id: "architecture", title: "Architecture & retirement", horizon: "later",
      destination: "Replace a part without rebuilding its neighbors. Finish migrations and remove obsolete paths.",
      established: "Three independently runnable libraries/labs have separate worker ownership, guarded import closures and combined verification. The architecture gate passes after bounded classification repairs. Notebook/chat behavior and original graph consumers are preserved; package publication remains separate.",
      evidence: { label: "Independent lane integration evidence", href: "docs/project/reviews/2026-11-27-parallel-library-lanes.md" },
      outcome: {
        authority: "proposed",
        id: "remove-authoring-blocker", title: "Remove a demonstrated obstacle to authoring",
        finish: "A selected product workflow identifies a concrete boundary or cost; a bounded repair removes it while preserving complete existing consumers.",
        excludes: "A speculative architecture campaign, new task queue or unrelated CSS rollout.",
        source: { label: "Infrastructure admission criteria", href: "docs/project/strategy.md" }
      }
    },
    {
      id: "authoring", title: "Authoring & the LLM loop", horizon: "later",
      destination: "Compose useful explanations quickly through a small, discoverable API with precise repair feedback.",
      established: "The first twelve bounded outcomes are accepted: seven references, selected-object discovery, deliberate matrix reuse and one actual revised artifact traversing export/reopen/return. Existing chat proposals revise prose; broader authoring and other-family reuse remain separate work.",
      evidence: { label: "Accepted studio finish and preserved limits", href: "docs/project/reviews/2026-11-27-studio-finish-review.md" },
      outcome: {
        authority: "approved",
        id: "discoverable-mathematical-authoring", title: "Find, insert and substantively revise mathematical objects",
        finish: "Search accepted references and capabilities, insert fresh matrix/quadratic objects through typed slots, and explicitly preview/accept one checked matrix operand/view revision from chat. Preserve native history, source pins and a real-response review gate.",
        excludes: "Implicit model-call approval, universal schemas, arbitrary patches/code, mixed-book migration, new mathematical families in the first tranche, and deployment.",
        source: { label: "Approved first tranche and proposed later horizon", href: "docs/project/reviews/2026-11-27-second-twelve-loop-horizon.md" }
      }
    },
    {
      id: "representations", title: "Domain representations", horizon: "later",
      destination: "Refer precisely to domain objects and relationships across explanations, transformations and questions. Each domain retains its own meaning and validity rules.",
      established: "Matrix selections retain entry identity and product provenance. Typed spaces, basis-aware maps, derivatives and versioned caches provide foundations. The quadratic notebook demonstrates one bounded operation-to-view workflow; cross-family reuse remains unproved. Mathematical support and visual acceptance stay distinct.",
      evidence: { label: "Matrix identity and scope", href: "docs/project/authoring/concise-domain-api.md" },
      outcome: {
        authority: "proposed",
        id: "linked-mathematical-authoring", title: "Author linked symbolic and graphical objects",
        finish: "The accepted quadratic is the first caller. A matrix caller must establish reuse before the proposed 24-outcome mathematical portfolio expands; each new family retains its declared support and review gates.",
        excludes: "Implementation before scope review, exhaustive Vim parity, arbitrary CAS or implicit graphing, and automatic visual promotion. The earlier explanation/practice reuse proof remains a later application.",
        source: { label: "Proposed mathematical programme and acceptance gates", href: "docs/project/2026-11-25-mathematical-authoring-programme.md" }
      }
    },
    {
      id: "journeys", title: "Connected explanations", horizon: "later",
      destination: "Build understanding through a purposeful detour, a better question and a return to the same evidence.",
      established: "The opt-in inverse guide restores a private prediction, column and playback position after reload. Two Jacobian readings share the same eight passages. Three new examples reused existing editors and renderers.",
      evidence: { label: "Return example, authoring trials and measured costs", href: "docs/project/reviews/2026-12-18-connected-notebooks.md" },
      outcome: {
        authority: "approved",
        id: "connected-mathematical-journeys", title: "Connect explanations and recover a learner's original question",
        finish: "Inspect an inverse example, return after reload and try the idea in a different setting. Measure additional authoring work and compare two orders with the same source.",
        excludes: "Default adoption, generalizing a new interaction before judgment, grading, personal data export, live model calls and publication.",
        source: { label: "Approved scope and limits", href: "docs/project/reviews/2026-12-18-connected-notebooks.md" }
      }
    },
    {
      id: "reader", title: "Reader & presentation", horizon: "next",
      destination: "Organized mathematical reference pages reveal relationships among rules. Readers can open a derivation, expand one unfamiliar correspondence between words, symbols and geometry, then return to the same place. Compact figures and fine lines support that experience.",
      established: "The author liked the popup and the persistence across views in Isolate x. The newcomer reading and evidence of learning remain open.",
      evidence: { label: "A definition beside the mark", href: "docs/project/reviews/2026-12-19-guiding-attention.md" },
      outcome: {
        authority: "approved",
        id: "one-point", title: "One percentage point",
        finish: "Compare 2% and 3% growth, follow the ratio through the logarithm, then change how long the advantage lasts in two prepared readings.",
        excludes: "Public release, outreach, application work, live model calls, generalizing the reader and claims about learning.",
        source: { label: "The demo we want", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
      }
    },
    {
      id: "practice", title: "Personal practice", horizon: "later",
      destination: "Use contextual questions to develop understanding over time, retaining mistakes and partial knowledge.",
      established: "Question projections and rehearsal experiments provide ingredients. The durable co-creative practice loop is still a product milestone.",
      evidence: { label: "Practice milestone", href: "docs/project/threads/co-creative-practice.md" },
      outcome: {
        authority: "proposed",
        id: "durable-practice-loop", title: "One question survives an attempt, revision and later return",
        finish: "After a reload, retrieve the exact question version, assistance conditions and mistake or uncertainty note from an attempt, then reopen the mathematical context. Preserve the old attempt when revising the question.",
        excludes: "A scheduling algorithm, automatic learner model or embedded chatbot.",
        source: { label: "Practice proposal", href: "docs/project/reviews/2026-10-28-next-step-review.md" }
      }
    },
    {
      id: "learning", title: "Experiments & workbench", horizon: "later",
      destination: "Learn systematically from examples, recover useful findings, and keep unfinished commitments visible.",
      established: "The grid/saddle and linked section/planar-return exemplars are accepted. Exact mathematical and camera return, retained uploads and lifecycle behavior have bounded evidence. Prepared native notation, compiled publication artifacts and dependency manifests already exist; a unified reusable player and broad device performance remain unproved.",
      evidence: { label: "Section acceptance and reusable-player discussion", href: "docs/project/reviews/2026-11-25-graph-sections-planar.md" },
      outcome: {
        authority: "proposed",
        id: "reusable-animation-stage", title: "Reuse one prepared animation across contexts",
        finish: "After selecting scope and host/renderer boundaries, one existing animation plays chosen sequences in article and compact-card contexts, retains direct returns and measures preparation and loading costs. Reuse existing source, measurement, clock and dependency owners.",
        excludes: "Implicit implementation approval, universal WebGL text or graph conversion, a replacement semantic model, broad iframe rollout, general clipping, matrix authoring and publication.",
        source: { label: "Reusable-stage exploration after acceptance", href: "docs/project/reviews/2026-11-25-graph-sections-planar.md" }
      }
    }
  ],
  completed: [
    {
      title: "Moving between a step and the whole",
      scope: "The algebra-overview-motion milestone distinguishes the pullback to Lesson, the slide to Compare and the deeper explanation. The author approved the persistence. Transfer remains untested.",
      source: { label: "Review overview motion", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      title: "Two ways back into Isolate x",
      scope: "The algebra-reference-navigation milestone linked Lesson and Compare to the same steps. Browser checks cover finding the earlier division and returning to the interrupted logarithm. Whether the table teaches the contrast remains open.",
      source: { label: "Review Lesson and Compare", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      title: "Isolate x in the accepted watch cards",
      scope: "The algebra-first-encounter milestone brought an unknown factor and exponent into the same reader, with an inline detour and exact return. The author accepted the section changes. Whether newcomers can solve the final problem independently remains open.",
      source: { label: "Review section changes in Isolate x", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      title: "Six editable mathematical starters checked",
      scope: "Six examples across four notebook families support editing, undo and return. Four import paths passed in isolated Chromium. The product preview runs a separate checkout. Connected guides and learning transfer remain open.",
      source: { label: "December stewardship evidence", href: "docs/project/reviews/2026-12-16-kp-stewardship.md" }
    },
    {
      title: "First twelve-loop studio horizon accepted",
      scope: "The final matrix Copy/Derive/Transclude and actual-response authoring journey are accepted, closing the original bounded horizon. Eight final Chromium/Firefox reuse cases pass. One matrix family and short prose trials do not establish arbitrary generation, cross-family reuse or learning efficacy.",
      source: { label: "Final acceptance and evidence", href: "docs/project/reviews/2026-11-27-studio-finish-review.md" }
    },
    {
      title: "Accepted actual-response annotation revision",
      scope: "One explicitly authorized Codex turn produced a valid two-sentence fraction annotation in 9.3 seconds. Native preview and human judgment passed; shared chat and notebook were unchanged. Existing tests cover acceptance, rejection and undo. This closes the bounded foundation outcome, not general conversational authoring.",
      source: { label: "Actual response and acceptance", href: "docs/project/reviews/2026-11-27-contextual-revision-trial.md" }
    },
    {
      title: "Question-led mathematical reference collection accepted",
      scope: "A static index organizes seven accepted hosts. A fresh matrix example and signed-weight revision were authored through product controls, exported and reopened with independent saved positions. A shared loading defect needed repair; actual-model revision and general reuse remain incomplete.",
      source: { label: "Collection acceptance and bounded evidence", href: "docs/project/reviews/2026-11-27-studio-reference-collection.md" }
    },
    {
      title: "Section question and exact return accepted",
      scope: "A source-pinned question preserves prediction, reveal and local comparison across reload, returning to the original source, camera, progress, object and disclosures. The user accepts orientation; nested detours and learning efficacy remain unproved.",
      source: { label: "Accepted context return", href: "docs/project/reviews/2026-11-27-section-context-return.md" }
    },
    {
      title: "Independent saddle-section reference accepted",
      scope: "A checked saddle source mounts outside the experiment with independent editing, camera/playback and URL restoration. Existing renderer, single-curve paint and fallback are preserved. Arbitrary surfaces, shared-context rendering and notebook integration remain separate.",
      source: { label: "Accepted reusable section", href: "docs/project/reviews/2026-11-27-saddle-section-reuse.md" }
    },
    {
      title: "Editable R2 projection accepted",
      scope: "Integer vector inputs drive linked native notation and projection geometry through the existing compiler and eight-step sampler. Signed, orthogonal and zero cases, URL return and local discovery are checked; the user accepts the presentation. Persistent notebook reuse and broad promotion remain separate.",
      source: { label: "Projection acceptance and evidence", href: "docs/project/reviews/2026-11-27-inner-product-projection.md" }
    },
    {
      title: "Notebook linked views and quadratic forms accepted",
      scope: "Notebook and reference reuse the accepted linked matrix player. Quadratic graphs expose expanded, vertex and real-factored forms from the same source coefficients; numerical gaps remain explicit. Default adoption preserves native history and lazy boundaries. Cross-notebook live subscription and actual model usefulness remain separate.",
      source: { label: "Linked views acceptance and promotion", href: "docs/project/reviews/2026-11-27-linked-math-views.md" }
    },
    {
      title: "Linked matrix geometry and shared theme accepted",
      scope: "One source and one playhead link weighted columns to their sum beside the equation. Signed/zero cases, seek, reload and theme checks passed. Acceptance permits bounded notebook reuse; contextual revision still needs a real-response usefulness trial.",
      source: { label: "Studio visual acceptance and limits", href: "docs/project/reviews/2026-11-27-studio-foundations.md" }
    },
    {
      title: "Connected matrix explanation accepted",
      scope: "The actual notebook matrix and single vector drive the existing column-combination explanation. Native history, invalid-draft recovery, lazy loading, disposal and independent occurrence playback are checked. Acceptance closes this exemplar; saved reference reuse is a separate successor.",
      source: { label: "Acceptance and preservation evidence", href: "docs/project/reviews/2026-11-27-matrix-notebook-explanation.md" }
    },
    {
      title: "Matrix notebook G2 accepted",
      scope: "One bounded matrix/vector resource supports native editing/history, linked symbolic and graphical views, local view settings, independent copies and saved drafts. Animation integration and shared-adapter promotion remain separate.",
      source: { label: "G2 acceptance and limits", href: "docs/project/reviews/2026-11-27-matrix-notebook-adapter.md" }
    },
    {
      title: "Three independent library lanes checked",
      scope: "Interaction, matrix/vector resources and an existing saddle player run, build and test independently, with separate worker paths and one integration owner. Browser and dependency checks establish the bounded fixtures; product adoption and general SDK promotion remain separate.",
      source: { label: "Lane completion and review URLs", href: "docs/project/reviews/2026-11-27-parallel-library-lanes.md" }
    },
    {
      title: "Head-on mesh absence accepted",
      scope: "The user accepts complete saddle removal when facing its section, including manual rotation. Firefox and Chromium verify zero surface submissions and restoration. Geometric restriction is a separately approved successor to provisional opacity withdrawal; shared promotion remains separate.",
      source: { label: "Head-on correction and successor", href: "docs/project/reviews/2026-11-25-graph-section-withdrawal.md" }
    },
    {
      title: "Saddle section and planar return accepted",
      scope: "One moving y=c section stays linked to its equation, can be inspected in x/z coordinates and returns to the saved 3D camera. The user accepts that bounded presentation. Staged transparency is a separately approved successor; reusable player design and shared renderer promotion remain separate.",
      source: { label: "Section acceptance and evidence", href: "docs/project/reviews/2026-11-25-graph-sections-planar.md" }
    },
    {
      title: "Direct GPU grid and saddle accepted",
      scope: "The user accepts one isolated coordinate grid and shaded saddle with retained geometry, reversible curvature and explicit Three comparison. Label backing is removed. Shapes, sections, exact planar endpoints and shared renderer promotion remain separate.",
      source: { label: "Pilot acceptance and measured limits", href: "docs/project/reviews/2026-11-25-direct-webgl-graph.md" }
    },
    {
      title: "Linked quadratic authoring accepted",
      scope: "G1 accepts one persistent quadratic with discoverable graph, derivative and tangent operations, reversible tangent motion, local views and reload. This closes M0; matrix reuse, cross-notebook imports, broad mathematical support and LLM-driven editing remain separate work.",
      source: { label: "G1 acceptance, evidence and limits", href: "docs/project/reviews/2026-11-25-quadratic-authoring.md" }
    },
    {
      title: "Refined workspace frame accepted",
      scope: "The quiet padded beige modeline sits above pickers, the editor header is hidden, and the pane retains a neutral edge with accessible focus cues. This closes the bounded frame refinement; mathematical authoring and broader row/filter promotion remain separate successors.",
      source: { label: "Frame acceptance and preservation evidence", href: "docs/project/reviews/2026-11-25-next-step-review.md" }
    },
    {
      title: "Persistent conversation in the KP editor accepted",
      scope: "The user confirmed the local Codex conversation works. Its saved thread, drafts, streaming and explicit recovery remain the foundation. Rich editing and passage notes are a separate successor milestone.",
      source: { label: "Persistent chat and user acceptance", href: "docs/project/reviews/2026-11-25-kp-persistent-chat.md" }
    },
    {
      title: "Fraction notebook style comparison and rhythm accepted",
      scope: "Shared light Paper, named color swatches, object/property style comparison, masthead elevation and parent-owned spacing refine the focused notebook exemplar. This accepts its presentation, not general editor extraction.",
      source: { label: "Accepted refinement and preserved scope", href: "docs/project/reviews/2026-11-25-workbench-kp-object-boundary.md" }
    },
    {
      title: "Unified fraction notebook surface accepted",
      scope: "One masthead, matching prose fonts, reversible split motion and red modal cursors preserve the native player. Universal typography, exposed styles and a focused-buffer workflow remain successor work.",
      source: { label: "User acceptance and checked candidate", href: "docs/project/reviews/2026-11-24-unified-notebook-surface.md" }
    },
    {
      title: "Nested fraction structure editing accepted",
      scope: "One split-view exemplar supports optional titles, metadata, nested main text, list/outline presentation, folding and reversible block operations. V1/V2 drafts remain recoverable and the native player is preserved. This does not establish a general editor or whole-book performance.",
      source: { label: "User acceptance and bounded evidence", href: "docs/project/reviews/2026-11-24-structure-editor.md" }
    },
    {
      title: "A short orientation surface is accepted",
      scope: "The user accepts the dashboard and continuity workflow. Initial reconciliation reduced the three entrypoints from 22,754 to 1,544 words; checked budgets keep them short as direction changes. Earlier commitments remain in labeled history.",
      source: { label: "Orientation scope and preservation evidence", href: "docs/project/reviews/2026-11-08-project-orientation.md" }
    },
    {
      title: "A repeatable briefing checks direction and reads actual progress",
      scope: "The orientation command checks source agreement, approval boundaries and reading budgets, then reads the selected Theseus contract. It reports unavailable data explicitly. Human judgment still owns the dashboard's clarity and strategic interpretation.",
      source: { label: "Workflow, checks and remaining judgment", href: "docs/project/reviews/2026-11-08-project-orientation.md" }
    },
    {
      title: "Independent readings and focused return in the accepted reader",
      scope: "Two questions share one checked algebra source with distinct reading versions; a scripted follow-up returns to the original referent and reading position. This integrates existing foundations into this host. It is not a live conversational generation system; the physics content reused an already-existing authoring path.",
      source: { label: "Bounded result and effort critique", href: "docs/project/reviews/2026-11-08-explanation-first.md" }
    },
    {
      title: "One complete explanation preserved and accepted",
      scope: "The first explanation-first reader proof retains thirteen baseline paragraphs, separates six prose units from four mathematical states, and preserves the accepted attention treatment. The user accepts the explanation. No novice outcome, universal authoring support or general speedup is claimed.",
      source: { label: "Explanation acceptance and measured limits", href: "docs/project/reviews/2026-11-08-explanation-first.md" }
    },
    {
      title: "Annotations integrated into the accepted document reader",
      scope: "The same checked algebra explanation uses the accepted reader; prose and annotations have distinct reading moments, the fractional reader is preserved and the standalone shell is retired. The user accepts the integrated candidate after its typography and attention refinements. Wider promotion remains separate.",
      source: { label: "Integration and subsequent visual acceptance", href: "docs/project/reviews/2026-10-31-annotation-reader.md" }
    },
    {
      title: "Two-reader attention lifecycle accepted",
      scope: "Annotation presence follows reading position; story and restored focus release to neutral through one presentation owner. Both readers pass desktop/phone Chromium and Firefox checks, and the user accepts the treatment. Several-target comments and catalogue promotion remain separate.",
      source: { label: "Attention behavior, safeguards and costs", href: "docs/project/reviews/2026-11-08-reader-attention.md" }
    },
    {
      title: "Algebra card teardown releases callbacks before the clock",
      scope: "The Firefox disposed-clock diagnostic is reproduced and the shared owner repaired. Three native card hosts and both production edition sources pass lifecycle checks, including visibility ordering and retained-page restoration. No visual redesign or broader lifecycle framework.",
      source: { label: "Lifecycle regression and integration evidence", href: "docs/project/reviews/2026-11-08-algebra-teardown.md" }
    },
    {
      title: "Root tooling and selected algebra styles organized",
      scope: "87 specialized configs moved; tracked root entries fall from 120 to 34. All 124 CSS files are inventoried and four private algebra style paths are retired with complete consumers and automatic preservation evidence. Broader CSS cleanup, editor work and the reader's visual judgment remain separate.",
      source: { label: "Maintenance scope, verification and costs", href: "docs/project/reviews/2026-11-08-maintenance.md" }
    },
    {
      title: "Anchored annotation treatment accepted",
      scope: "The user accepts commentary beside the mathematical parts it explains. This closes the local visual experiment; prose coordination, document-reader integration and several-target comments remain separate work.",
      source: { label: "Scoped acceptance and successor", href: "docs/project/decisions/2026-10-31-annotation-attention-and-reader-consolidation.md" }
    },
    {
      title: "Shared algebra mounting converted",
      scope: "Composed algebra and distribute/collect share a validated reader owner. Old experiment mount and endpoint paths are removed; native lifecycle checks and complete consumer costs are preserved. Style ownership was deliberately left to a separate successor.",
      source: { label: "Mount conversion evidence", href: "docs/project/reviews/2026-10-30-shared-algebra-mount.md" }
    },
    {
      title: "Readable passage handoffs accepted",
      scope: "The fractional reader keeps generous spacing and readable explanations through exchange. Local acceptance; other layouts remain separate.",
      source: { label: "Acceptance and checks", href: "docs/project/2026-10-29-document-theater-ui.md" }
    },
    {
      title: "Obsolete algebra facade removed",
      scope: "Nine importers and two aliases converted. Saved source formats preserved. A finished bounded retirement; broader coupling remains.",
      source: { label: "Retirement closeout", href: "docs/project/reviews/2026-10-29-algebra-api-retirement.md" }
    }
  ],
  changes: [
    {
      id: "practice-priority", on: "2026-10-28",
      before: "Reader refinement and further explanation production.",
      after: "Co-creative personal practice becomes the leading product direction.",
      reason: "Questions, mistake context and repeated return are the user's primary interest. Explanations serve as experiments for the medium.",
      source: { label: "Priority decision", href: "docs/project/decisions/2026-10-28-co-creative-practice-priority.md" }
    },
    {
      id: "bounded-repair", on: "2026-10-29",
      before: "One facade retirement completed; broader host and style coupling remains.",
      after: "Propose bounded ownership repairs, then return to the practice proof. The broader workbench stays deferred; the repair campaign has not been approved.",
      reason: "Make reuse demonstrable and finish conversions without allowing infrastructure work to indefinitely displace the product goal.",
      source: { label: "Repair roadmap", href: "docs/project/reviews/2026-10-29-next-step-review.md" }
    },
    {
      id: "visible-continuity", on: "2026-10-29",
      before: "Direction and closure are spread across documents and historical dashboard entries.",
      after: "Add this bounded vision view; retain the repair recommendation and deferred horizons.",
      reason: "Repeated starts need visible finish lines and an honest record of changed commitments.",
      source: { label: "Vision UI contract", href: "docs/project/2026-10-29-project-vision-ui.md" }
    },
    {
      id: "independent-workbench-proposal", on: "2026-10-30",
      before: "Shared mounting was the recommended next delivery; the workbench horizon was one complete experiment with retained findings.",
      after: "Propose an independent collaboration workspace with exact references, revision comparison and a durable practice return. Shared mounting retains its original finish line as the first KP engine repair; neither new run is approved.",
      reason: "The user wants parallel development, rapid improvement of the tools used to build UI, and recoverable experiments that produce lasting lessons. Test that value in one usable workflow before expanding the platform.",
      source: { label: "Bounded workbench proposal", href: "docs/project/2026-10-30-independent-workbench-v1.md" }
    },
    {
      id: "shared-mount-closure", on: "2026-10-30",
      before: "Shared algebra mounting remained the first proposed KP engine repair.",
      after: "The approved mount conversion is complete. Selected-family style ownership is a separate successor; anchored explanation remains the next KP product proposal.",
      reason: "The original two-consumer finish line passed its preservation and integration checks. Retain that completion rather than expanding it into an indefinite architecture task; the workbench lane remains independent.",
      source: { label: "Bounded engine closeout", href: "docs/project/reviews/2026-10-30-shared-algebra-mount.md" }
    },
    {
      id: "anchored-algebra-candidate", on: "2026-10-30",
      before: "The next KP product proposal was anchored explanation; document projection and style ownership remained future repairs.",
      after: "The user approved one bounded algebra candidate. Review its situated commentary before reuse; retain document theater ownership as a later repair, with its accepted behavior preserved.",
      reason: "The repaired native mount can support a visible teaching experiment now. Test whether proximity makes the explanation useful before building shared annotation infrastructure; the independent workbench retains its separate direction.",
      source: { label: "Canonical review packet", href: "docs/project/reviews/2026-10-30-anchored-algebra.md" }
    },
    {
      id: "annotation-acceptance-and-consolidation", on: "2026-10-31",
      before: "A separate card-hosted annotation candidate awaited review while document projection remained a later repair.",
      after: "The annotation treatment is accepted. This KP lane next consolidates it into the accepted document reader, with its own moment of attention and retirement of the replaced shell. Several-target comments remain future work; no successor contract has started.",
      reason: "The user values annotations as explanations but objects to format sprawl and competition with normal prose. Keep the useful treatment and complete its integration; the editor workbench remains separately owned.",
      source: { label: "Accepted reader direction", href: "docs/project/decisions/2026-10-31-annotation-attention-and-reader-consolidation.md" }
    },
    {
      id: "annotation-reader-candidate", on: "2026-10-31",
      before: "The annotation treatment was accepted and consolidation into the document reader was the proposed successor.",
      after: "The user approved consolidation. Review the integrated reader's distinct annotation moments; the shared document projection replaces the separate card shell while preserving the fractional reference.",
      reason: "Complete the accepted format rather than adding another host. The implementation is a visual candidate, not shared annotation promotion; several-target comments and the separate workbench retain their boundaries.",
      source: { label: "Integrated candidate and preservation evidence", href: "docs/project/reviews/2026-10-31-annotation-reader.md" }
    },
    {
      id: "joint-attention-goal-clarification", on: "2026-11-04",
      before: "The visible north star described mathematical practice; recent work foregrounded local reader and algebra repairs.",
      after: "Restore the broader goal of human/LLM-authored explanations and precise joint attention across symbolic domains. Retain mathematical practice as the first proving ground, the reader checkpoint and all existing finite finish lines.",
      reason: "The user asks how local work leads to developing an eye for what matters. The proposed successor tests one complete explanation, situated follow-up and revision; it is not a new implementation commitment or a claim of general domain support.",
      source: { label: "Capability progression and proposed successor", href: "docs/project/reviews/2026-11-04-next-step-review.md" }
    },
    {
      id: "maintenance-with-limited-human-review", on: "2026-11-08",
      before: "The integrated annotation reader's visual judgment was the recommended next action.",
      after: "Recommend the existing bounded algebra style-ownership conversion while human-review availability is limited. The reader checkpoint stays pending, and the explanation-first successor remains the product direction; no new run has started.",
      reason: "Current sources show cross-example CSS imports and preview/edition dependencies. Complete one ownership repair with automatic preservation checks, retaining the original finish line and deferring new visual decisions.",
      source: { label: "Consolidation scope and evidence", href: "docs/project/reviews/2026-11-08-next-step-review.md" }
    },
    {
      id: "root-scope-and-parallel-editor-clarification", on: "2026-11-08",
      before: "Algebra style ownership was the proposed first maintenance outcome, with directory cleanup described mainly through source ownership.",
      after: "First group specialized root tooling configs. Inventory the full CSS set, then retain the algebra ownership conversion with its original finish line. Coordinate explicit KP/editor ownership before implementation; no new run has started.",
      reason: "The user clarifies that the clutter is in the project root and confirms a parallel editor session. Source inspection finds 91 root configs and 124 tracked CSS files in this checkout; the earlier 96-file count has no recovered counting scope.",
      source: { label: "Clarified scope and handoff", href: "docs/project/reviews/2026-11-08-next-step-review.md" }
    },
    {
      id: "maintenance-delivery-and-lifecycle-follow-up", on: "2026-11-08",
      before: "Root configuration ownership and a complete CSS inventory preceded the proposed algebra style conversion; implementation had not begun.",
      after: "The user approved sustained maintenance. Root organization and the bounded algebra style conversion now have preservation evidence and finite closure. A pre-existing Firefox teardown diagnostic supplies the next nonvisual repair candidate; the reader checkpoint and explanation-first product direction remain.",
      reason: "Reduce accidental coupling while human review is scarce. Preserve distinct static/initial CSS consumers instead of broadening their styles to reduce file count; record measured costs and the independent editor boundary.",
      source: { label: "Maintenance evidence and retained limitations", href: "docs/project/reviews/2026-11-08-maintenance.md" }
    },
    {
      id: "algebra-teardown-closure", on: "2026-11-08",
      before: "A pre-existing Firefox teardown diagnostic was the next bounded nonvisual repair candidate after maintenance.",
      after: "The user approved that successor and its shared-owner repair now has native and production-edition evidence. Return the next product action to the pending integrated reader review; retain the explanation-first successor and separately proposed navigation cleanup.",
      reason: "Close the observed reliability failure without letting maintenance indefinitely replace the teaching interaction. The completed repair retains its finite boundary and unchanged visual behavior.",
      source: { label: "Bounded repair closeout", href: "docs/project/reviews/2026-11-08-algebra-teardown.md" }
    },
    {
      id: "reader-attention-lifecycle", on: "2026-11-08",
      before: "The integrated reader had separate annotation moments, but presence was binary and restored focus could outlive its purpose.",
      after: "The user approved the full two-reader attention successor: reversible note fades, bounded story and URL focus, and one replaceable presentation policy. Review the candidate in the existing reader; retain the explanation-first experiment afterward.",
      reason: "Improve shared attention without creating another format or content-specific styling path. Preserve semantic sources, native paint and the earlier integration finish line; keep exact visual judgment and broader promotion distinct.",
      source: { label: "Approved scope and implemented evidence", href: "docs/project/reviews/2026-11-08-reader-attention.md" }
    },
    {
      id: "reader-accepted-explanation-proof-next", on: "2026-11-08",
      before: "The integrated reader and attention-lifecycle candidate awaited human visual judgment; explanation-first translation remained a retained successor proposal.",
      after: "The user approves the current two-reader treatment. Close those finite checkpoints and recommend one rich explanation translated into the same host, followed by repeatable authoring and precise revision. No new implementation run is approved.",
      reason: "The immediate ownership repairs make the next product proof viable, while example-specific assembly and unmeasured authoring costs remain. Let useful explanations identify the next abstraction instead of continuing broad CSS cleanup by default.",
      source: { label: "Approval and medium-term assessment", href: "docs/project/reviews/2026-11-08-medium-term-progression.md" }
    },
    {
      id: "explanation-accepted-reuse-next", on: "2026-11-08",
      before: "The reader treatment was accepted, but preserving a rich explanation through it remained a proposal.",
      after: "The user approves the progression and accepts its first complete explanation. Close that finite proof and pressure repeatable authoring next, with situated revision as the reader successor.",
      reason: "The accepted manuscript preserves the argument with no shared runtime or CSS change. A second question can now reveal actual assembly friction before a broader abstraction is promoted.",
      source: { label: "Accepted explanation and next boundary", href: "docs/project/reviews/2026-11-08-explanation-first.md" }
    },
    {
      id: "existing-capability-versus-missing-host", on: "2026-11-08",
      before: "The approved progression sought explanation preservation, reuse, situated return and a structurally different caller.",
      after: "Those bounded experiments are closed. The user accepts the physics content but challenges the cost of demonstrating an already-existing workflow. Recommend the concrete missing host integration instead of more confirmation of existing capability.",
      reason: "The algebra work adds local wiring; the physics compiler and rail already worked. Source reuse does not establish shared reader presentation, conversational generation or learner transfer. Preserve the completed finite scope and require a new bounded proposal for host convergence.",
      source: { label: "User critique and remaining boundary", href: "docs/project/reviews/2026-11-08-explanation-first.md" }
    },
    {
      id: "authoring-direction-and-orientation", on: "2026-11-08",
      before: "Co-creative practice was the leading product priority. A physics-reader migration was recommended after the explanation experiment.",
      after: "Authoring exceptional reusable material becomes the first product center; adaptation, practice and the library remain the horizon. Orientation infrastructure is approved now. A live authoring/revision proof is proposed next; physics migration is deferred.",
      reason: "The user wants responsive customization and exceptional featured content, and names getting lost as the main blocker. Preserve completed work while making approval boundaries and the product progression explicit.",
      source: { label: "Accepted direction and disposition of prior commitments", href: "docs/project/decisions/2026-11-08-authoring-expert-attention.md" }
    },
    {
      id: "technical-reference-and-teaching-exemplar", on: "2026-11-09",
      before: "What counts was the first real revision source and a possible main teaching exemplar.",
      after: "Keep it as a technical reference; develop the fractional-equation reader around a more consequential learner question. Guided theaters orient entry immediately, paragraphs use shared indentation, and beats carry one small instructional job while ordinary prose preserves the argument.",
      reason: "The user finds the reasoning clear but the topic contrived, and identifies unannotated entry and long beats as obstacles to reading. Technical reuse does not establish featured teaching quality.",
      source: { label: "Accepted exemplar and reading refinement", href: "docs/project/principles/document-theater-reading.md" }
    },
    {
      id: "notebook-requirements-and-approval", on: "2026-11-24",
      before: "Authoring-to-practice is approved; the fractional reasoning candidate awaits editorial review. A Markdown-backed authoring pilot was recommended during notebook exploration.",
      after: "The user clarifies persistent identity, nested scope and cross-notebook reuse, then approves sustained implementation of one two-notebook JSON proof. Retain the earlier programme and dashboard discussion as return paths.",
      reason: "An easier Markdown editor would not test the requested document ownership and scoped composition. Reuse the existing matrix scene and review one exemplar before generalization.",
      source: { label: "Clarified requirements and approved proof", href: "docs/project/reviews/2026-11-24-next-step-review.md" }
    },
    {
      id: "direct-fraction-notebook", on: "2026-11-24",
      before: "The matrix notebook proved identity, nesting and scoped reuse through an inspector-style composition surface; its writing experience was unaccepted.",
      after: "The user chooses direct Jupyter-like editing, accepts ProseMirror with embedded CodeMirror and selective metadata, then approves one fraction split-editor exemplar. The earlier proof and broader programme remain preserved.",
      reason: "The user prefers the fraction layout and wants to edit the notebook itself beside its rendered reading. This tests the interaction without replacing the semantic model or generalizing the editor across domains.",
      source: { label: "Accepted interaction direction and bounded trial", href: "docs/project/reviews/2026-11-24-fraction-notebook-editor.md" }
    },
    {
      id: "typed-article-and-inline-source", on: "2026-11-24",
      before: "The first split editor proves direct prose, checked specifications, UUID persistence and browser recovery; the byline is fixed and inline links/math are not editable objects.",
      after: "The user approves typed title/authors, contextual metadata, link-source reveal, inline KaTeX, one local caption and lighter serif typography in the same fraction exemplar, with frequent progress updates.",
      reason: "The user wants rich article writing with selectively exposed structure. Preserve the earlier checkpoint and existing reader authority while testing the specific interactions before a general component system.",
      source: { label: "Approved six-part successor scope", href: "docs/project/reviews/2026-11-24-rich-fraction-editor.md" }
    },
    {
      id: "nested-content-split-editor", on: "2026-11-24",
      before: "The rich editor candidate supplies typed article fields and inline source editing; its typography remains unaccepted and ordinary blocks are flat.",
      after: "The user approves agenda items 1–3: reader-like editing, nested content blocks and direct structure operations, retaining the split view and starting in Vim Normal mode. The earlier candidate stays recoverable.",
      reason: "Content may be composed into articles or reused separately. Optional titles and child structure test that direction in one exemplar. MathML is declined; the wider style, search, transclusion and authoring agenda remains deferred.",
      source: { label: "Approved structure-editing successor", href: "docs/project/reviews/2026-11-24-structure-editor.md" }
    },
    {
      id: "unified-notebook-presentation", on: "2026-11-24",
      before: "The nested structure editor is accepted, but duplicate mastheads and pane toolbars divide the experience; the reader and editor use different fonts.",
      after: "The user approves one masthead, editor serif typography in the preview, a sliding split transition and red block/line cursors. Structural editing remains accepted and preserved.",
      reason: "The writing workspace should open around the reading without losing context or adding another layer of headers. This is a presentation refinement in one exemplar, not a model or public-reader migration.",
      source: { label: "Approved unified-surface scope", href: "docs/project/reviews/2026-11-24-unified-notebook-surface.md" }
    },
    {
      id: "focused-animation-buffer", on: "2026-11-24",
      before: "The accepted split shows similar prose twice, while special-object editors have inconsistent keyboard behavior.",
      after: "The accepted direction is one rich document with focused source beside the current animation, optional full Preview, and separate Save/Run semantics. Styles and help/basic Ex follow; custom motions and text objects are parked.",
      reason: "Spend screen space on feedback for the object being edited and preserve the return path. The subsequent go approves the focused workflow, styles and help/basic Ex in one exemplar.",
      source: { label: "Focused-buffer next-step review", href: "docs/project/reviews/2026-11-24-focused-buffer-next-step-review.md" }
    },
    {
      id: "notebook-style-refinement", on: "2026-11-24",
      before: "The focused notebook candidate exposes styles in a flat list, with differing light backgrounds and separate paragraph/stage spacing.",
      after: "The user approves one presentation refinement: shared beige, named swatches, object/property search and grouping, masthead shadow and parent-owned gaps. The checked focused candidate remains recoverable.",
      reason: "Authors need to compare related styles and control document rhythm without deciphering hex values. This refines the exemplar; it does not accept broader promotion or change content and animation authority.",
      source: { label: "Approved style refinement", href: "docs/project/reviews/2026-11-24-notebook-style-comparison.md" }
    },
    {
      id: "separate-workbench-kp-object", on: "2026-11-25",
      before: "The accepted notebook combines general editing with KP-specific authoring, and the conversation explores a broader Codex workbench.",
      after: "The user approves one workbench object adapter: general source drafts and commands remain independent; KP retains domain validation and native rendering. The accepted notebook remains available.",
      reason: "Test the ownership boundary through an actual useful edit before extracting the rich editor or building more conversation infrastructure. The authoring-to-practice programme remains the return path.",
      source: { label: "Approved bounded integration", href: "docs/project/reviews/2026-11-25-workbench-kp-object-boundary.md" }
    },
    {
      id: "propose-real-llm-revision", on: "2026-11-25",
      before: "The separate object adapter proves manual source editing and KP-owned preview; the existing native conversation has not been joined to object proposals.",
      after: "Recommend one real contextual LLM revision next, using the existing session and domain owners. The user asks when LLMs enter the workflow; implementation approval is not inferred from that question.",
      reason: "Test the actual authoring benefit now rather than extending manual editor infrastructure. Retain the bounded adapter, accepted notebook and broader programme as separate foundations and return paths.",
      source: { label: "LLM authoring next-step review", href: "docs/project/reviews/2026-11-25-llm-authoring-next-step.md" }
    },
    {
      id: "select-kp-persistent-chat", on: "2026-11-25",
      before: "The proposed next step was a contextual object revision through the independent native workbench.",
      after: "The user explicitly selects persistent general chat inside the KP editor and authorizes borrowing existing session/recovery behavior. One local bridge serves the fraction editor exemplar; notebook and rendering authority stay separate.",
      reason: "Establish a durable conversation where the user is already working before narrowing it to automatic object proposals. Preserve the independent adapter and broader authoring-to-practice return path.",
      source: { label: "Approved persistent chat implementation", href: "docs/project/reviews/2026-11-25-kp-persistent-chat.md" }
    },
    {
      id: "select-rich-kp-chat", on: "2026-11-25",
      before: "Persistent chat is accepted. Exploration of Spindle, reusable interaction libraries and queryable records raises broader architecture options.",
      after: "The user returns to the existing KP Chat window for one rich editor exemplar with small notes, passage comments and tags. Share local profiles while keeping storage and model history separate; broader extraction stays a later choice.",
      reason: "Make the current conversation useful for writing and returning to exact context without waiting for a general workspace or library migration. Preserve the accepted chat milestone and wider authoring programme.",
      source: { label: "Approved rich chat scope", href: "docs/project/reviews/2026-11-25-kp-rich-chat.md" }
    },
    {
      id: "select-keyboard-chat", on: "2026-11-25",
      before: "The rich chat and annotation candidate is checked, with permanent controls and separate editor surfaces. Its presentation has not been accepted.",
      after: "The user approves one scrolling column, a retained draft appearing in Insert mode, a Ctrl-C transient, and explicit topic, branch and orientation return paths.",
      reason: "Reduce repeated context reconstruction while preserving native conversation history, independent notes and safe draft recovery. This authorizes the bounded interaction exemplar, not a general workspace or editor-library promotion.",
      source: { label: "Approved keyboard conversation design", href: "docs/project/reviews/2026-11-25-keyboard-chat.md" }
    },
    {
      id: "select-persistent-composition-windows", on: "2026-11-25",
      before: "The checked keyboard chat hides its composer on Escape and shares a global masthead with the notebook.",
      after: "The user keeps the composer permanently visible, moves the masthead into the KP page window, and approves staggered translucent surfaces with stable phone-width columns and animated focus elevation.",
      reason: "Keep the writing place available while consulting output or the KP page. Repair the observed reload flash at theme startup and preserve the existing buffers, player and native sessions.",
      source: { label: "Approved persistent composition and windows", href: "docs/project/reviews/2026-11-25-windowed-chat.md" }
    },
    {
      id: "reject-right-sliding-chat", on: "2026-11-25",
      before: "The user requested a shared masthead, full-width KP and a more transparent chat sliding from the right.",
      after: "The user rejected that visible candidate and requested an earlier layout. Its source changes were removed, restoring the preceding window version while clarifying the exact rollback target.",
      reason: "The result did not match the desired experience. Retain draft, session and theme-startup guarantees; do not continue or promote the rejected presentation.",
      source: { label: "Rejected overlay and rollback checkpoint", href: "docs/project/reviews/2026-11-25-overlay-chat.md" }
    },
    {
      id: "restore-pre-window-text-widths", on: "2026-11-25",
      before: "The first window candidate capped both text columns at 360px, and that narrowing survived removal of the rejected sliding overlay.",
      after: "The user requests restoration of the earlier 440px KP prose and roughly 490px desktop chat text widths.",
      reason: "Restore the identified reading measure without changing the current window behavior, saved content or native conversation sessions.",
      source: { label: "Requested text-width correction", href: "docs/project/reviews/2026-11-25-windowed-chat.md" }
    },
    {
      id: "select-recency-window-stack", on: "2026-11-25",
      before: "The restored candidate uses fixed left/right window positions and a page-owned masthead, with corrected 440px KP and 491px chat text columns.",
      after: "The user explicitly selects 55vw outer windows, recency ordering that moves active work to the upper left, and a stationary global masthead. Keep the restored reading columns centered inside each window.",
      reason: "Give active work a consistent front position while retaining context, drafts and native animation. This replaces the earlier layout candidate without resuming the rejected sliding overlay or authorizing a general window framework.",
      source: { label: "Approved recency stack and preservation boundary", href: "docs/project/reviews/2026-11-25-recency-window-stack.md" }
    },
    {
      id: "reject-recency-stack", on: "2026-11-25",
      before: "The approved 55vw recency stack moved active work to the upper left beneath a global masthead; functional preservation checks passed.",
      after: "The user rejected the visible treatment and requested a fixed split, Codex left and KP right. Discuss Org-based issue tracking without Emacs before implementing that replacement.",
      reason: "The moving window arrangement did not serve the desired experience. Retain data and editing guarantees, stop this visual candidate, and do not interpret an issue-tracking question as authorization to migrate trackers.",
      source: { label: "Rejection and requested fixed split", href: "docs/project/reviews/2026-11-25-fixed-chat-split.md" }
    },
    {
      id: "clarify-equal-static-split", on: "2026-11-25",
      before: "The fixed split was selected after rejecting the moving stack, with implementation held for the Org discussion.",
      after: "The user explicitly clarifies equal side-by-side 50% panes, no animations, and permission to center the solitary pane. Resume that bounded correction.",
      reason: "Remove the overcomplicated moving layout while keeping the existing writing and reading state. The Org discussion remains separate from repository execution ownership.",
      source: { label: "Clarified static split and preservation boundary", href: "docs/project/reviews/2026-11-25-fixed-chat-split.md" }
    },
    {
      id: "select-joined-chat-editors", on: "2026-11-25",
      before: "The fixed split passed preservation checks, with a centered chat column and fixed bottom-third draft.",
      after: "The user approves two independent ProseMirror instances in one full-pane bordered flex column, with internal padding, a growing composer, speaker labels and code/tool folding.",
      reason: "Keep navigation and folding while making the chat simpler to read and write. Native Codex remains authoritative; view preferences and draft state are independent. Preserve the completed static split instead of extending its finished scope.",
      source: { label: "Joined chat discussion and approved refinement", href: "docs/project/reviews/2026-11-25-joined-chat-composer.md" }
    },
    {
      id: "record-multiplexer-and-select-modeline", on: "2026-11-25",
      before: "The joined chat exemplar passed its scoped checks. Discussion expanded to contextual return, coordinated agents, common object operations, MCP and storage.",
      after: "The user asks to preserve the full vision and implement a bounded cosmetic successor: no default line numbers, matching reading spacing, inactive-pane dimming and a bottom mode/pane/time bar.",
      reason: "Make focus and context easier to perceive while preserving the future design without starting a general multiplexer or replacing domain data owners.",
      source: { label: "Recorded vision and finite candidate proofs", href: "docs/project/2026-11-25-multiplexer-vision.md" }
    },
    {
      id: "replace-veil-with-pane-and-line-focus", on: "2026-11-25",
      before: "The checked modeline candidate dimmed inactive panes and retained adjacent chat wrapper borders. The user found cursor-only focus cues confusing.",
      after: "The user approves active-pane shadow, single separators, a default-size modeline and current-line emphasis, explicitly including existing custom block text.",
      reason: "Keep content legible and make the input location easier to find without moving the split or replacing editor state. Web Components and new reusable text components remain future proofs.",
      source: { label: "Approved focus pass and preservation boundary", href: "docs/project/reviews/2026-11-25-workspace-focus-lines.md" }
    },
    {
      id: "select-fruit-picker-exemplar", on: "2026-11-25",
      before: "The focus pass has a checked candidate and remains available for visual judgment. The broader multiplexer design includes common pickers.",
      after: "The user approves a fruit-only floating picker with a small ProseMirror query, five suggestions, fuzzy matching and keyboard selection.",
      reason: "Try the interaction and reliable context return before binding it to files, sessions or other resources. Retain prior focus work without calling it visually accepted or expanding it into a framework.",
      source: { label: "Approved picker walkthrough and finite scope", href: "docs/project/reviews/2026-11-25-fruit-picker.md" }
    },
    {
      id: "select-workspace-command-registry", on: "2026-11-25",
      before: "The fruit picker has an accepted presentation. Toolbar callbacks, chat transients and Ex commands expose overlapping actions separately.",
      after: "The user approves shared command identities and M-x, adding Ctrl-x Ctrl-x as an alternative launcher. Existing buttons remain connected to those commands.",
      reason: "Make current actions discoverable while preserving the pane, selection and object they operate on. The fruit milestone stays finite; broader resource pickers and remote protocols remain separate.",
      source: { label: "Approved workspace command proposal", href: "docs/project/reviews/2026-11-25-workspace-commands.md" }
    },
    {
      id: "select-vim-binding-coverage", on: "2026-11-25",
      before: "Workspace commands have a checked candidate. Prose, source editors and transcript navigation expose different Vim behavior without one complete support reference.",
      after: "The user approves an M-x coverage checklist built from a pinned Vim command index, with explicit implementation states for each surface.",
      reason: "Make missing and partial behavior visible before choosing more bindings to implement. The prior command and focus candidates retain their review status; this inventory does not authorize new Vim behavior.",
      source: { label: "Approved Vim coverage scope", href: "docs/project/reviews/2026-11-25-vim-binding-coverage.md" }
    },
    {
      id: "select-floating-row-picker", on: "2026-11-25",
      before: "Vim coverage has a checked reference/support audit and a full-height panel. Fruit and command pickers render their own row shapes.",
      after: "The user approves a floating Vim exemplar with structured rows, explicit matching fields and a C-h tag-filter transient, followed by human review before M-x adoption.",
      reason: "Make richly annotated results compact and navigable while preserving their metadata, ownership and exact return context. Retain the prior reference and support evidence; replace only its presentation. This does not approve new Vim behavior or a universal domain schema.",
      source: { label: "Approved floating rows and filters", href: "docs/project/reviews/2026-11-25-row-picker.md" }
    },
    {
      id: "vim-priority-and-mathematical-programme-proposal", on: "2026-11-25",
      before: "The floating Vim picker has a checked candidate; broader modal editing and connected mathematical-object authoring were discussion. Representation reuse in explanation and practice was a later proposal.",
      after: "Document the Vim design and accept conventional core plus semantic commands, keeping parity gaps visible. Propose linked mathematical authoring and a finite animation portfolio; retain the row-picker review and earlier practice reuse as separate commitments and horizons.",
      reason: "The user wants major symbolic and graphical capabilities to compose through autocomplete without an exhaustive editor rebuild. Source inspection finds reusable foundations but missing integration. A quadratic and matrix caller must establish the workflow before broad promotion; no mathematical implementation run is approved.",
      source: { label: "Accepted priority and linked review proposals", href: "docs/project/decisions/2026-11-25-vim-core-and-semantic-commands.md" }
    },
    {
      id: "workspace-frame-before-mathematics", on: "2026-11-25",
      before: "The Vim and mathematical programme are documented; the checked row-picker candidate retains its review boundary.",
      after: "The user endorses that direction and requests a larger elevated modeline and temporary editor-header removal first. Recommend one bounded workspace-frame pass, then the saved quadratic and matrix authoring callers. Picker containment already feels right; preserve its placement.",
      reason: "Finish the immediate workspace refinement while keeping the mathematical return path explicit. This records a next-step recommendation, not an implementation result or permission to resume old runs. Broader row/filter acceptance and promotion gates remain separate.",
      source: { label: "Frame request, clarification and recommended sequence", href: "docs/project/reviews/2026-11-25-next-step-review.md" }
    },
    {
      id: "approve-workspace-frame", on: "2026-11-25",
      before: "The workspace frame is the proposed immediate refinement, with the quadratic authoring workflow as the return path.",
      after: "The user approves implementation. Select one frame/header package and a visual checkpoint, preserving the native editor/session owners and picker placement. The older row-picker contract retains its completed implementation and separate review boundary.",
      reason: "Make the workspace boundary and status legible, then resume the mathematical sequence without expanding this presentation slice into a new window system.",
      source: { label: "Approval and bounded implementation", href: "docs/project/reviews/2026-11-25-next-step-review.md" }
    },
    {
      id: "refine-workspace-frame", on: "2026-11-25",
      before: "The first checked frame candidate places pane buttons, Commands and routine save status in an elevated modeline. It still defaults to the dark palette.",
      after: "The user requests a quieter bar with more spacing and end padding, removing those labels and routine save messages. Restore the prior beige surface and correct the rendered reader's startup color before the mathematical return.",
      reason: "Keep workspace orientation through mode, time and keyboard commands without crowding the frame. Reader and editor theme ownership must agree before the delayed editing bridge loads.",
      source: { label: "Requested quiet modeline and beige startup revision", href: "docs/project/reviews/2026-11-25-next-step-review.md" }
    },
    {
      id: "accept-frame-propose-quadratic", on: "2026-11-25",
      before: "The checked frame refinements await review while mathematical authoring remains the intended return path.",
      after: "The user accepts the repaired frame and asks what comes next. Close that bounded outcome and recommend M0: a persistent quadratic with discoverable graph, derivative and tangent operations, followed by a matrix reuse proof.",
      reason: "Return from workspace refinement to useful mathematical authoring. Prove one complete editable relationship before generalizing adapters or expanding the animation portfolio; no mathematical implementation starts with this recommendation.",
      source: { label: "Accepted frame and next-step review", href: "docs/project/reviews/2026-11-25-next-step-review.md" }
    },
    {
      id: "approve-quadratic-exemplar", on: "2026-11-25",
      before: "The frame is accepted and M0 quadratic authoring is the recommended successor.",
      after: "The user approves implementing M0 in the existing notebook: persistent resource, applicable operations, linked equation/graph/derivative/tangent and reload. Keep the matrix caller behind G1 and the wider programme proposed.",
      reason: "Prove the discoverable mathematical object through one complete authoring workflow while preserving the accepted workspace and domain owners.",
      source: { label: "M0 approval and delivery boundary", href: "docs/project/2026-11-25-mathematical-authoring-programme.md" }
    },
    {
      id: "quadratic-ready-for-g1", on: "2026-11-25",
      before: "M0 is approved while mathematical resources are not yet integrated into the notebook.",
      after: "A selected quadratic notebook now exposes persistent source/derived objects, native symbolic and 2D views, captured commands, tangent playback and local occurrences. Deliver the checked candidate for G1 without promoting the adapter or opening M1.",
      reason: "The complete first workflow is now inspectable. Human judgment should select its interaction and visual direction before a matrix caller tests whether the boundary generalizes.",
      source: { label: "G1 exemplar, verification and measured limits", href: "docs/project/reviews/2026-11-25-quadratic-authoring.md" }
    },
    {
      id: "accept-quadratic-propose-matrix-reuse", on: "2026-11-25",
      before: "The checked quadratic authoring exemplar awaits G1 visual and interaction judgment.",
      after: "The user accepts the exemplar and asks what it accomplishes. Close M0 and retain its finite finish; propose the existing M1 matrix/vector caller as a separate successor without starting it.",
      reason: "The first complete object-to-operation-to-view loop now has human acceptance. A structurally different caller is the next useful test of reuse before broader mathematical families or shared adapter promotion.",
      source: { label: "User acceptance and preserved scope", href: "docs/project/reviews/2026-11-25-quadratic-authoring.md" }
    },
    {
      id: "try-direct-webgl-grid-saddle", on: "2026-11-25",
      before: "M0 is accepted and matrix reuse is proposed. The independently owned workbench remains a later horizon in its original proposal.",
      after: "The user requests a direct WebGL coordinate grid and saddle experiment before returning to the mathematical programme. One isolated host tests appearance and cost against the current renderer; promotion requires visual review.",
      reason: "A bounded rendering experiment can test smooth lighting and retained GPU computation without changing semantic owners or presuming a full renderer replacement is worthwhile.",
      source: { label: "User-authorized grid and saddle pilot", href: "docs/project/2026-11-25-direct-webgl-graph-pilot.md" }
    },
    {
      id: "accept-direct-grid-saddle", on: "2026-11-25",
      before: "The isolated grid/saddle is checked and awaiting visual judgment; matrix reuse remains proposed.",
      after: "The user accepts the appearance with a label-background correction and asks about metrics, shapes, sections and 2D return. Close the bounded pilot and propose a linked section/planar-view proof without starting it or retiring Three.",
      reason: "The first visual result is accepted. Different geometry and reversible planar inspection would test whether a bounded direct renderer serves the mathematical programme before accumulating a general rendering engine.",
      source: { label: "Acceptance, label correction and discussion", href: "docs/project/reviews/2026-11-25-direct-webgl-graph.md" }
    },
    {
      id: "approve-saddle-section-return", on: "2026-11-25",
      before: "The accepted grid/saddle suggests a linked cross-section and planar return proof; its implementation is proposed.",
      after: "The user agrees and authorizes that bounded proof. Extend the isolated experiment with a moving section, linked equation, reversible planar inspection and exact saved-camera return, then stop for visual review.",
      reason: "This tests a useful mathematical explanation workflow while preserving numerical authority and renderer optionality. Other shape families and a Three replacement remain unapproved.",
      source: { label: "Section/2D approval and scope", href: "docs/project/2026-11-25-graph-sections-planar-pilot.md" }
    },
    {
      id: "accept-section-explore-reusable-stage", on: "2026-11-25",
      before: "The bounded saddle section and reversible planar inspection await visual judgment.",
      after: "The user accepts the exemplar and proposes controlled reusable stages, prepared token positions, WebGL relationships and selective versioned asset imports. Preserve this as design exploration without starting a renderer migration.",
      reason: "Reuse in articles, flashcards and contextual returns should reduce repeated configuration and preparation. Existing measured native scenes and compiled assets are foundations; iframe ownership and text rendering need separate judgment.",
      source: { label: "Acceptance and new design discussion", href: "docs/project/reviews/2026-11-25-graph-sections-planar.md" }
    },
    {
      id: "approve-section-staged-withdrawal", on: "2026-11-25",
      before: "The accepted section still uses a color-only surface fade, whose opaque depth can hide the planar curve and grid until the endpoint.",
      after: "The user approves fading faces before wireframe as rotation begins. Add actual transparency and independent section visibility in this exemplar, then review the timing and foreground treatment.",
      reason: "The section should become clear progressively rather than appear when an invisible surface finally stops occluding it. Keep the source and saved camera; this does not start the reusable-player proposal.",
      source: { label: "Approved withdrawal scope", href: "docs/project/2026-11-25-graph-section-withdrawal.md" }
    },
    {
      id: "approve-section-geometric-restriction", on: "2026-11-26",
      before: "The head-on absence correction is accepted; the surface withdraws through provisional opacity phases during the camera turn.",
      after: "The user approves narrowing the visible y interval from both sides toward y=c, retaining the shape and paint of surviving surface regions and the original red section.",
      reason: "Rotation projects depth but does not select a cross-section. Clipping communicates restriction without suggesting that the surface deforms. Preserve the prior mathematical, camera and lifecycle guarantees.",
      source: { label: "Geometric clipping approval and scope", href: "docs/project/2026-11-26-graph-section-clipping.md" }
    },
    {
      id: "prefer-compact-question-led-vignettes", on: "2026-11-26",
      before: "Reusable-stage discussion follows the graph experiments; the established product aim is teaching people what to notice.",
      after: "The user specifies compact graphs, thin 1px lines and many small vignettes per topic. Trigonometric geometry and a one-page Halmos syntax companion are candidate material. Each vignette makes one consequential relationship or distinction stand out.",
      reason: "Small, focused visual explanations should fit naturally into reading and revisiting a topic. Record the direction while preserving readable notation, full reasoning and current scope; no global style migration or content campaign begins.",
      source: { label: "Compact vignette direction and scope", href: "docs/project/decisions/2026-11-26-compact-question-led-vignettes.md" }
    },
    {
      id: "clarify-reference-gestalt-and-composition", on: "2026-11-26",
      before: "The assistant emphasized compact, question-led vignettes and small teaching moments.",
      after: "The user clarifies that gestalt, composability and repeat visits are primary: organized pages of trig identities, calculus rules and practical mathematics open derivation animations when a rule is selected.",
      reason: "The reference page supplies the whole; reusable derivations explain its parts on demand. Preserve compact styling and semantic identity without making a linear lesson or required quiz the default. This is a product clarification, not a new implementation approval.",
      source: { label: "Reference-first clarification", href: "docs/project/decisions/2026-11-26-compact-question-led-vignettes.md" }
    },
    {
      id: "approve-independent-library-lanes", on: "2026-11-27",
      before: "The graph clipping candidate awaits judgment; reusable stages and matrix authoring remain proposed after restoring default fraction scrolling.",
      after: "The user approves three independently runnable development lanes: interaction primitives, mathematical objects and an existing animation player, with one integration owner. Preserve the current product and defer broader promotion.",
      reason: "Parallel development needs enforceable boundaries and small independent fixtures. Existing ownership gaps and editor-to-notebook dependencies make separation concrete work; separate repositories would add premature release coordination.",
      source: { label: "Approved parallel scope and ownership", href: "docs/project/2026-11-27-parallel-library-lanes.md" }
    },
    {
      id: "independent-lanes-checked", on: "2026-11-27",
      before: "Parallel library separation was approved, with existing notebook and graph behavior preserved.",
      after: "Three separately built/tested fixtures and enforced boundaries complete the bounded infrastructure outcome. Propose the existing matrix-notebook successor using the new API; broader workspace and player promotion remain separate.",
      reason: "The independent workers now have concrete APIs and fixtures. Further infrastructure should follow observed needs in a product consumer instead of expanding the completed separation milestone.",
      source: { label: "Checked delivery and bounded successor", href: "docs/project/reviews/2026-11-27-parallel-library-lanes.md" }
    },
    {
      id: "approve-matrix-notebook", on: "2026-11-27",
      before: "The checked matrix API had only an independent lab consumer.",
      after: "The user approves a thin notebook adapter with linked views, editing and persistence, stopping at G2.",
      reason: "Exercise the extracted boundary in a useful product workflow before generalizing it.",
      source: { label: "Approved matrix notebook scope", href: "docs/project/2026-11-27-matrix-notebook-adapter.md" }
    },
    {
      id: "matrix-notebook-checked", on: "2026-11-27",
      before: "The independent matrix API needed a product consumer to test its usefulness.",
      after: "The notebook now consumes it through editing, views and history. Stop at G2 judgment; shared-adapter promotion remains separate.",
      reason: "A second mathematical family exercises the product without another evaluator. Production evidence required a data-only entrypoint to preserve lazy loading.",
      source: { label: "Checked matrix workflow and limits", href: "docs/project/reviews/2026-11-27-matrix-notebook-adapter.md" }
    },
    {
      id: "accept-matrix-notebook-propose-explanation", on: "2026-11-27",
      before: "The bounded matrix notebook was checked and awaiting G2 judgment.",
      after: "The user accepts it and asks what comes next. Close that outcome and propose connecting the notebook source to the existing column-combination explanation; successor implementation remains unapproved.",
      reason: "A useful product consumer now exercises the separated mathematics API. The next concrete authoring gap is reusable explanation from that same source, rather than more disconnected fixtures or speculative generalization.",
      source: { label: "Acceptance and next-step review", href: "docs/project/reviews/2026-11-27-next-step-review.md" }
    },
    {
      id: "approve-matrix-explanation", on: "2026-11-27",
      before: "The accepted notebook had linked static views; connecting its source to the existing column explanation was proposed.",
      after: "The user approves the bounded parallel implementation, with one notebook exemplar and a human review before promotion.",
      reason: "Connect authored mathematical objects to reusable explanations while retaining their source identities and existing renderer owners.",
      source: { label: "Approved scope and ownership", href: "docs/project/reviews/2026-11-27-next-step-review.md" }
    },
    {
      id: "matrix-explanation-checked", on: "2026-11-27",
      before: "The accepted notebook source and existing column animation were separate consumers.",
      after: "A genuine single-vector adapter connects them through saved occurrences, contextual commands and lazy playback. Combined source, lifecycle, browser and loading checks pass; stop for presentation judgment.",
      reason: "This exercises reusable explanation from the actual authored object without a fabricated second vector, new choreography or a universal player. Explicit module ownership and lifecycle repairs preserve the boundary.",
      source: { label: "Checked explanation and review instructions", href: "docs/project/reviews/2026-11-27-matrix-notebook-explanation.md" }
    },
    {
      id: "accept-connected-matrix-explanation", on: "2026-11-27",
      before: "The connected notebook explanation was checked and paused at its human review boundary.",
      after: "The user says go resume; record acceptance and close the three-package outcome. Propose saved-resource reuse in an independent reference card as a separate finite successor.",
      reason: "The resumed contract had only its review remaining. Preserve its completion and test the reference-page reuse goal without expanding the completed milestone or automatically starting the larger mathematical programme.",
      source: { label: "Acceptance and reference-card recommendation", href: "docs/project/reviews/2026-11-27-matrix-reference-card-next-step.md" }
    },
    {
      id: "approve-matrix-reference-card", on: "2026-11-27",
      before: "The connected notebook explanation was accepted; saved-source reuse in a second host was proposed.",
      after: "The user approves the bounded reference-card successor: export a source snapshot, replay independently, retain local playback, and review one card.",
      reason: "Test the practical reusable-reference workflow without inventing a universal player or adding mathematical families.",
      source: { label: "Approved reference-card boundary", href: "docs/project/reviews/2026-11-27-matrix-reference-card-next-step.md" }
    },
    {
      id: "matrix-reference-card-checked", on: "2026-11-27",
      before: "A notebook matrix explanation had no independent saved-source reader.",
      after: "The exported source now opens in a standalone reference card with atomic local persistence and revision-safe playback. Chromium/Firefox workflow and complete production closure checks pass; stop at the card review.",
      reason: "A real second host demonstrates source reuse without loading the editor or inventing another player, while keeping visual promotion and live subscriptions separate.",
      source: { label: "Reference-card evidence and review", href: "docs/project/reviews/2026-11-27-matrix-reference-card.md" }
    },
    {
      id: "accept-matrix-reference-card", on: "2026-11-27",
      before: "The independent reference card was checked and awaiting its presentation review.",
      after: "The user says good; accept the card and close its finite contract. Recommend a separate small shelf for several named snapshots, without starting implementation.",
      reason: "The accepted authoring-to-reference workflow now supports one saved card. Keeping several examples addresses a concrete return limitation while preserving this completed milestone.",
      source: { label: "Accepted card and proposed shelf", href: "docs/project/reviews/2026-11-27-reference-shelf-next-step.md" }
    },
    {
      id: "approve-matrix-reference-shelf", on: "2026-11-27",
      before: "The independent card was accepted; a shelf for repeated return was proposed separately.",
      after: "The user approves named snapshots, filtering and per-card playback, preserving the existing saved record and requiring explicit same-source updates.",
      reason: "Keep authored examples available for return without adding another renderer or mathematical family.",
      source: { label: "Approved shelf boundary", href: "docs/project/reviews/2026-11-27-reference-shelf-next-step.md" }
    },
    {
      id: "matrix-reference-shelf-checked", on: "2026-11-27",
      before: "Opening a different source replaced the reader's only saved card.",
      after: "Named snapshots now retain independent playback and use the existing floating picker. Explicit update/copy decisions and atomic migration pass Chromium/Firefox checks; stop at the three-card review.",
      reason: "This makes repeated return practical while preserving source identity, the accepted player and the small reader dependency boundary.",
      source: { label: "Shelf evidence and review", href: "docs/project/reviews/2026-11-27-reference-shelf.md" }
    },
    {
      id: "accept-reference-shelf-propose-geometry", on: "2026-11-27",
      before: "The checked shelf awaited its three-card interaction review.",
      after: "The user accepts it and asks to continue. Close the shelf contract and propose linking the existing symbolic column explanation to a source-driven 2D graph as a separate outcome.",
      reason: "Source authoring, reuse and repeated return now work. The next larger benefit is expressing the same mathematical relationships geometrically, rather than extending shelf management indefinitely.",
      source: { label: "Shelf acceptance and geometry proposal", href: "docs/project/reviews/2026-11-27-matrix-geometry-next-step.md" }
    },
    {
      id: "approve-studio-foundation-tranche", on: "2026-11-27",
      before: "The shelf is accepted; the user reviews a twelve-loop horizon and an assessment of style and architectural independence.",
      after: "The user approves continued work on the recommendations, including parallel ownership. Begin coherent visual defaults and linked matrix geometry, with independent discovery and bounded contextual revision.",
      reason: "Make new explanations cheaper to author and reuse while preventing independent workers from multiplying visual defaults. Keep visual judgments local and the completed shelf intact.",
      source: { label: "Approved delivery boundaries and horizon", href: "docs/project/reviews/2026-11-27-twelve-loop-horizon.md" }
    },
    {
      id: "accept-linked-views-propose-projection", on: "2026-11-27",
      before: "Notebook reuse and opt-in quadratic forms were checked and awaiting presentation review.",
      after: "The user accepts the candidate and resumes. Adopt the forms in ordinary quadratic graphs and close the finite linked-views milestone; propose a separately scoped R2 inner-product/projection exemplar.",
      reason: "The existing matrix and quadratic workflows now demonstrate linked reuse. A new geometric relationship offers more authoring value than extending the completed milestone, while preserving the unresolved actual-model trial.",
      source: { label: "Linked views acceptance and next boundary", href: "docs/project/reviews/2026-11-27-linked-math-views.md" }
    },
    {
      id: "approve-editable-projection", on: "2026-11-27",
      before: "Linked views were complete; a separately scoped R2 projection was proposed.",
      after: "The user approves implementation. Reuse the earlier projection compiler and reversible sampler in one editable independent reference, with integer inputs, explicit zero cases and a local relationship picker.",
      reason: "Make another important relationship authorable while preserving the old fixed catalogue artifact and deferring broader integration until the new exemplar is reviewed.",
      source: { label: "Approved projection and preservation boundary", href: "docs/project/reviews/2026-11-27-inner-product-projection.md" }
    },
    {
      id: "accept-projection-propose-notebook-reuse", on: "2026-11-27",
      before: "The independent editable R2 projection was checked and awaiting its visual judgment.",
      after: "The user accepts the presentation. Close the bounded exemplar and recommend separately scoped notebook reuse through persistent source identity, native history and occurrence-local playback.",
      reason: "A second real host would make the accepted relationship reusable in authored explanations while keeping completion, product usefulness and broader promotion distinct.",
      source: { label: "Acceptance and successor boundary", href: "docs/project/reviews/2026-11-27-inner-product-projection.md" }
    },
    {
      id: "approve-projection-notebook-reuse", on: "2026-11-27",
      before: "The accepted independent projection had URL restoration but no persistent notebook resource.",
      after: "The user asks to continue as long as possible along the prior recommendations. Add the bounded persistent notebook host, sharing the accepted renderer, with native history, linked views and independent copies; stop at its second-host review.",
      reason: "Connect the new mathematical family to the earlier reuse recommendation instead of accumulating isolated demonstrations. Preserve the broader studio horizon and the unresolved actual-model trial.",
      source: { label: "Notebook reuse scope and evidence", href: "docs/project/reviews/2026-11-27-projection-notebook-reuse.md" }
    },
    {
      id: "accept-projection-notebook-continue-composition", on: "2026-11-27",
      before: "The saved projection notebook awaited second-host judgment.",
      after: "The user accepts it and continues the studio horizon. Close notebook reuse; scope one editable composition and signed-area reference with its own exemplar gate.",
      reason: "Reuse now works for projection. A different mathematical relationship tests ordered maps and orientation without enlarging the completed notebook milestone.",
      source: { label: "Composition scope and preservation", href: "docs/project/reviews/2026-11-27-composition-area.md" }
    },
    {
      id: "accept-composition-continue-notebook", on: "2026-11-27",
      before: "The ordered-map and signed-area reference awaited canonical visual judgment.",
      after: "The user accepts it and resumes the recommended saved notebook reuse. Close the reference milestone; share its accepted player with persistent matrix-pair resources and local occurrences.",
      reason: "Make the mathematical explanation reusable within authored prose before adding another isolated family. Preserve the second-host review and pending actual-model trial.",
      source: { label: "Accepted reference and bounded successor", href: "docs/project/reviews/2026-11-27-composition-notebook-reuse.md" }
    },
    {
      id: "accept-composition-notebook-continue-trig", on: "2026-11-27",
      before: "Persistent matrix pairs and linked explanations awaited notebook-host judgment.",
      after: "The user approves and resumes. Close notebook reuse; continue studio outcome 8 with one circle-coordinate and sine/cosine reference.",
      reason: "Test a periodic relationship through existing expression and graph owners, retaining a fresh exemplar gate rather than widening completed matrix work.",
      source: { label: "Circle/trig scope and preservation", href: "docs/project/reviews/2026-11-27-circle-trig.md" }
    },
    {
      id: "accept-circle-continue-accumulation", on: "2026-11-27",
      before: "The circle coordinate and sine/cosine reference awaited canonical visual review.",
      after: "The user accepts it and resumes. Close the circle reference; continue studio outcome 9 with one exact polynomial accumulation reference.",
      reason: "Extend the reference collection from pointwise values to signed contributions and totals, retaining separate semantic owners and a fresh visual gate.",
      source: { label: "Accumulation scope and preservation", href: "docs/project/reviews/2026-11-27-polynomial-accumulation.md" }
    },
    {
      id: "accept-accumulation-review-section-reuse", on: "2026-11-27",
      before: "The bounded accumulation reference awaited visual judgment; saddle clipping retained a separate earlier review gate.",
      after: "The user accepts accumulation and resumes studio outcome 10. Audit the existing saddle/player boundaries and ask for the outstanding clipping judgment before extraction.",
      reason: "Move from isolated 3D demonstration toward author-controlled reuse while preserving the approved prerequisite and existing mathematical/rendering owners.",
      source: { label: "Section reuse audit and review boundary", href: "docs/project/reviews/2026-11-27-saddle-section-reuse.md" }
    },
    {
      id: "accept-clipping-resume-section-reuse", on: "2026-11-27",
      before: "Section reuse waited for the original clipping treatment to be accepted.",
      after: "The user approves that treatment and resumes checked-source extraction and the independent reference. The new host retains a separate visual checkpoint.",
      reason: "Reuse preserves an accepted treatment while testing parameter edits and independent occurrence ownership.",
      source: { label: "Clipping acceptance and bounded reuse", href: "docs/project/reviews/2026-11-27-saddle-section-reuse.md" }
    },
    {
      id: "accept-section-reference-continue-return", on: "2026-11-27",
      before: "The independent section reference awaited its host review.",
      after: "The user accepts it and resumes the studio horizon. Close reuse and continue outcome 11 with one authored question, prediction/reveal and pinned return context.",
      reason: "Make exploratory reading preserve its place in the larger explanation, using the accepted player rather than another mathematical family.",
      source: { label: "Context-return scope and review", href: "docs/project/reviews/2026-11-27-section-context-return.md" }
    },
    {
      id: "accept-context-return-continue-collection", on: "2026-11-27",
      before: "The section question and exact-context return awaited orientation review.",
      after: "The user accepts the interaction and resumes outcome 12: organize accepted references and measure one fresh product-authored mathematical contrast.",
      reason: "Test how the existing parts support useful author work and repeated retrieval without adding another mathematical family or eager renderer gallery.",
      source: { label: "Collection scope and proof boundaries", href: "docs/project/reviews/2026-11-27-studio-reference-collection.md" }
    },
    {
      id: "accept-collection-return-to-actual-model-trial", on: "2026-11-27",
      before: "The collection and fresh authored contrast awaited visual acceptance; actual-model revision remained parked.",
      after: "The user accepts the collection and resumes. Close its finite contract and return to the existing foundation revision package, with one concrete request prepared and the model-spending exclusion retained.",
      reason: "Resolve the central authoring uncertainty before adding another demonstration; preserve the existing shared chat draft and do not call the twelve-loop vision fully complete.",
      source: { label: "Actual-response trial readiness and authorization", href: "docs/project/reviews/2026-11-27-contextual-revision-trial.md" }
    },
    {
      id: "accept-actual-response-audit-twelve-outcomes", on: "2026-11-27",
      before: "The actual annotation awaited human judgment; the foundation counter did not describe the full twelve-item horizon.",
      after: "The user accepts the annotation. Close the foundation contract and identify ten bounded outcomes complete with deliberate reuse and integrated studio proof partial.",
      reason: "Preserve original finish lines and make the remaining product integration visible before adding mathematical breadth. The next bounded reuse scope is proposed, not silently authorized.",
      source: { label: "Twelve-loop evidence audit", href: "docs/project/reviews/2026-11-27-twelve-loop-review.md" }
    },
    {
      id: "approve-finish-deliberate-reuse-and-studio-proof", on: "2026-11-27",
      before: "The twelve-outcome audit retained deliberate reuse and one integrated authoring artifact as partial.",
      after: "The user says go all the way, approving a bounded matrix-family finish, then authorizes one additional isolated read-only model turn. The combined candidate retains human review before closing the horizon.",
      reason: "Connect the existing authoring and mathematical capabilities before adding families. Retain explicit Copy/Derive/Transclude semantics, publication boundaries, actual response evidence and the original preservation limits.",
      source: { label: "Approved finish and actual review artifact", href: "docs/project/reviews/2026-11-27-studio-finish-review.md" }
    },
    {
      id: "accept-studio-propose-reusable-mathematical-vocabulary", on: "2026-11-27",
      before: "The combined matrix reuse and actual-response artifact awaited final human judgment.",
      after: "The user accepts it and requests the next twelve loops. Close the original finite horizon; propose discoverable authoring, a second reuse family, meaningful-part links, concept recipes and richer linear-map explanations.",
      reason: "Make supported examples cheaper to author and connect before widening mathematical coverage. The charter and original boundaries remain; this request authorizes planning, not a new delivery run.",
      source: { label: "Successor horizon and first-tranche recommendation", href: "docs/project/reviews/2026-11-27-second-twelve-loop-horizon.md" }
    },
    {
      id: "approve-discoverable-authoring-first-tranche", on: "2026-11-28",
      before: "The accepted studio finish had a proposed twelve-loop successor.",
      after: "The user approves the recommended first tranche: metadata search, guided matrix/quadratic insertion and checked substantive matrix revision. The matrix interaction is reviewed before generalization; actual model calls remain separately authorized.",
      reason: "Make existing mathematical capability accessible before adding families, keeping the source constructors, native renderers, history and the finite first-horizon closure intact.",
      source: { label: "First-tranche approval and boundaries", href: "docs/project/reviews/2026-11-27-second-twelve-loop-horizon.md" }
    },
    {
      id: "applied-mathematics-and-return", on: "2026-12-18",
      before: "Authoring expert attention came first. The November insertion and mathematical revision tranche retains its own review boundary.",
      after: "The user endorses an interconnected applied mathematics curriculum, independent fluency and a public commons of reusable explanations. Connected journeys are proposed, awaiting a go-ahead.",
      reason: "Even with abundant generated answers, learners need to recognize useful questions and test assumptions. Skilled authors can preserve an exceptional passage while changing the surrounding journey.",
      source: { label: "Connected notebooks proposal", href: "docs/project/reviews/2026-12-18-connected-notebooks.md" }
    },
    {
      id: "approve-connected-notebooks", on: "2026-12-18",
      before: "The connected notebooks proposal awaited approval. The approved November insertion work was deferred at the first matrix interaction.",
      after: "The user approves the connected notebooks trial with an opt-in matrix review. The separate insertion work remains deferred under its original contract.",
      reason: "Help learners articulate uncertainty and reuse an idea in another setting. Preserve private attempts and distinguish a changed question from evidence of mastery.",
      source: { label: "Connected notebooks trial", href: "docs/project/reviews/2026-12-18-connected-notebooks.md" }
    },
    {
      id: "review-connected-return", on: "2026-12-18",
      before: "The matrix argument and the section example showed separate ways to return. Reusing passages across notebook families was still a proposal.",
      after: "The inverse interaction is available for review. The readings can be assembled in different orders and the ordinary notebook remains available independently.",
      reason: "Reopening the same evidence is now testable. Only a reader can tell us whether they can pick up the original question and use the insight somewhere else.",
      source: { label: "Try the connected notebooks", href: "docs/project/reviews/2026-12-18-connected-notebooks.md" }
    },
    {
      id: "guide-and-point-in-time", on: "2026-12-18",
      before: "The connected notebooks demonstrated reuse and return. The reader still had to imagine much of the change from prose.",
      after: "The charter now promises a guided path by scrolling, a way back after interruption and precise pointing before a learner knows the words. The silent channel is a proposed first test. Its implementation awaits approval.",
      reason: "If authors and readers can refer to the same object at the same instant, a learner can ask why this zero tells us less than the earlier one. The recording looks identical in both cases.",
      source: { label: "Proposed lesson · The silent channel", href: "docs/project/reviews/2026-12-18-silent-channel.md" }
    },
    {
      id: "choose-running-watch-ftc", on: "2026-12-18",
      before: "The mixer was the first proposed demonstration. The reader horizon called for a variation that preserved reasoning and exact return. The connected notebooks trial retains a separate open review.",
      after: "The running watch is the proposed flagship. The same run with a shorter averaging window tests adaptation. The chain rule and the origin of e are later directions. The mixer remains available for linear algebra. Implementation awaits a go.",
      reason: "Students and teachers can judge a familiar puzzle immediately. The moving average gives us a way to connect the geometry, the symbolic derivation and a question about one particular minus sign.",
      source: { label: "Proposed lesson · The running watch", href: "docs/project/reviews/2026-12-18-running-watch-ftc.md" }
    },
    {
      id: "approve-running-watch-ftc", on: "2026-12-18",
      before: "The user selected the running watch for planning. The connected notebook return still awaits its own review.",
      after: "One opt-in calculus lesson is approved through visual review. Keep the original tutorial available. The chain rule and e remain separate.",
      reason: "Try the three reader promises in one practical example whose symbols, geometry and timing can be checked together.",
      source: { label: "Approved lesson · The running watch", href: "docs/project/reviews/2026-12-18-running-watch-ftc.md" }
    },
    {
      id: "review-running-watch-ftc", on: "2026-12-18",
      before: "The original FTC tutorial linked a finite strip to a rate. The watch was approved for one opt-in round.",
      after: "One lesson is ready for visual review. The same run supplies a second watch and a teacher question without hints. Both the effect on attention and transfer to an unfamiliar case await judgment.",
      reason: "Review whether a reader can point back through a mathematical change and apply the reasoning before building another lesson.",
      source: { label: "Try the running watch", href: "docs/project/reviews/2026-12-18-running-watch-ftc.md" }
    },
    {
      id: "prioritize-watch-salience", on: "2026-12-19",
      before: "The first watch reached review. The chain rule was a possible sequel.",
      after: "Prioritize salience in the existing cancellation. One visual comparison is proposed. Preserve Unroll, Identify and Zoom out as future ways to revisit the same reasoning.",
      reason: "The reader could appreciate the motion and still have to decide which sentence mattered. Make that choice clear before adding another lesson or more ways to inspect it.",
      source: { label: "Guide the eye through one cancellation", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "approve-watch-salience", on: "2026-12-19",
      before: "The first reading exposed several competing explanations during the same change.",
      after: "One opt-in comparison is approved through visual judgment. Keep the original available and defer other passages.",
      reason: "Test timing first and add emphasis only where the reader still has to hunt.",
      source: { label: "Compare one cancellation", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-watch-salience", on: "2026-12-19",
      before: "The reading previewed the next comparison while the two copies of C were still moving.",
      after: "One guided variant is available for comparison. A short definition accompanies C and the result waits for the motion to settle. The original remains the default.",
      reason: "The reader can compare the same moments before deciding whether to keep this treatment. No broader change is approved.",
      source: { label: "Review the two readings", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "approve-watch-return", on: "2026-12-19",
      before: "The flat reading helped, but it was easy to miss a sentence changing while following the graph.",
      after: "Compare a single compact reading with rolling prose and a deliberate handoff to the shared area and signed terms.",
      reason: "A reader needs the previous thought to make sense of the next one. Keep both earlier readings available.",
      source: { label: "Enter C and return", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-watch-return", on: "2026-12-19",
      before: "The graph and its caption competed for space in the smaller composition.",
      after: "The compact watch keeps the previous thought, defines C below the graph and follows the two copies back. Visual judgment is open.",
      reason: "Use the empty equation line for the definition. Protect the width of the thin strips on phones.",
      source: { label: "Try the compact watch", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "approve-watch-theater", on: "2026-12-19",
      before: "The compact reading used different colored accents to lead the eye from one thought to another.",
      after: "Try one persistent scrim inside the bracket and carry the light from words to symbols to geometry.",
      reason: "A reader should recognize what matters even without learning a sequence of color cues.",
      source: { label: "Light the first bracket", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-watch-theater", on: "2026-12-19",
      before: "The equation and conclusion competed with the two edges in the first lighting pass.",
      after: "A softer comparison is ready. Follow the two C’s back to the shared area, then watch the edges light up and the bracket return to daylight.",
      reason: "Judge whether a steady background and moving light direct the eye without making the explanation feel busy.",
      source: { label: "Compare the little theater", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "approve-watch-cinema", on: "2026-12-19",
      before: "The moving light was visually interesting but the reader still had to search and catch up.",
      after: "Keep the bracket. Bring two seconds to a common baseline and let the eye compare them before seeing the arithmetic.",
      reason: "The reader wants one continuous focus and time to register each change on either screen size.",
      source: { label: "Bring the strips together", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-watch-cinema", on: "2026-12-19",
      before: "The two seconds now meet on one baseline. The reader still lost the argument between short captions.",
      after: "Teach why each representation fits. Author enough detail to expand a single unfamiliar step while keeping the main reading fluent. The watch experiment awaits approval.",
      reason: "A reader can follow the motion and still wonder why a question about speed became a comparison of areas.",
      source: { label: "One thought at a time", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "approve-watch-resolution", on: "2026-12-19",
      before: "The cinematic watch isolated the strips but left the connection from speed to area implicit.",
      after: "Keep the comparison and try one complete reading with an optional closer look at the area.",
      reason: "An author can give one unfamiliar step more room while letting a reader who understands it continue scrolling.",
      source: { label: "One explanation at two resolutions", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "compare-watch-placement", on: "2026-12-19",
      before: "The connected essay and optional area explanation made the argument easier for the first reader to follow.",
      after: "Keep both resolutions and compare the placement of the same prose before trying nested cards.",
      reason: "A paragraph can prepare the eye for a change or explain a graph already in view. A persistent question may help recall or compete for attention.",
      source: { label: "Captions and stacked cards", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "choose-watch-top", on: "2026-12-19",
      before: "Three positions for the same prose were open for comparison.",
      after: "Keep prose above the graph. Try two levels of explanation in that reading.",
      reason: "The author preferred the top text. The next question is whether the reader recognizes the suspended thought after each return.",
      source: { label: "Return through two levels", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "lift-watch-cards", on: "2026-12-19",
      before: "Two questions opened in the watch with a centered edge above the active reading.",
      after: "Keep the two explanations. Try a diagonal stack and let each sheet lift from its question.",
      reason: "The reader should be able to feel the depth of an explanation and find the interrupted thought again on a phone.",
      source: { label: "Lift a card and return", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "center-watch-cards", on: "2026-12-19",
      before: "A diagonal stack exposed the parent question. Each card found its own height.",
      after: "Settle both cards in one place. Mark optional questions and offer a named return at each ending.",
      reason: "The author found the depth clearer but wanted to recognize an invitation, a conclusion and a way back at a glance.",
      source: { label: "Center the cards and show the way back", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "retain-watch-cards", on: "2026-12-19",
      before: "Centered cards shared one surface. Questions appeared below the graph.",
      after: "Keep the interrupted sheets mounted. Link directly from claims, bring prose closer to the evidence and try fewer competing marks.",
      reason: "The author noticed snaps and unwanted scanning. Readers should be able to explore an inference without losing the argument.",
      source: { label: "Follow a claim into a retained card", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "propose-first-algebra-encounter", on: "2026-12-23",
      before: "The running watch showed how to recover an interrupted argument across two detours.",
      after: "Keep the watch for depth. Propose a familiar algebraic rearrangement as a first encounter.",
      reason: "A newcomer struggled to follow the watch. The author recalls immediate recognition from seeing a missing algebra step made visible.",
      source: { label: "What the first encounter should accomplish", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "propose-direct-algebra-opening", on: "2026-12-23",
      before: "The original proposal asked where a three went during one fractional equation.",
      after: "Name the skill directly. Consider contrasting an unknown factor with an unknown exponent.",
      reason: "The author wants immediate practical value for learners with different levels of fluency. The choice of first example remains open.",
      source: { label: "Isolate x", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "commit-to-shared-lesson-cards", on: "2026-12-23",
      before: "The watch retained its parent sheets. The root bracket and the next lesson's presentation were still open questions.",
      after: "The author chose the watch card design for root and nested passages across lessons. The algebra implementation remains proposed.",
      reason: "Separate demo pages multiplied CSS and design choices. New lessons should reuse the same reader and card behavior.",
      source: { label: "One card design across lessons", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "approve-algebra-in-reader-cards", on: "2026-12-23",
      before: "The retained explanations had a paper surface. The opening minute still had brackets.",
      after: "The author approved a watch review first, then Isolate x in the same reader. Ask a newcomer which operation changes and why.",
      reason: "Review continuity at the first entry and final return before sharing the card implementation with a second lesson.",
      source: { label: "Review the opening card", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-isolate-x", on: "2026-12-23",
      before: "The author wanted to review the opening minute before sharing its card design.",
      after: "The author accepted the watch card. Review the factor and exponent together in Isolate x, including a prediction without hints.",
      reason: "A familiar algebra step tests whether a newcomer sees a practical use for moving symbols. The watch remains the example of depth.",
      source: { label: "Review Isolate x", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-algebra-continuity", on: "2026-12-23",
      before: "The mathematical moves were deliberate, but several replacements happened in one frame.",
      after: "Review ordinary transitions in Isolate x before testing the final question with a newcomer. Broader reuse awaits review.",
      reason: "The author found sudden changes distracting even when the mathematics needed no special choreography.",
      source: { label: "Review continuity in Isolate x", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-algebra-sections", on: "2026-12-23",
      before: "The author preferred the smoother replacements. Some signs still flashed and new instructions flowed straight into a new task.",
      after: "Review the comparison and section headings in Isolate x. Let the score supply factors and the reader time their appearance.",
      reason: "A change of task deserves a moment of orientation. Authors should be able to specify a product without scheduling each sign.",
      source: { label: "Review section changes in Isolate x", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "propose-algebra-reference-navigation", on: "2026-12-23",
      before: "The previous review asked whether the two roles of x were clear and the change to independent practice recognizable.",
      after: "The author accepted the section changes. A generated outline and a comparison table in the same card are proposed, awaiting approval.",
      reason: "The author wants several organizations of one moment for navigation and hermeneutic review. A reader might remember a mathematical landmark more readily than a heading.",
      source: { label: "Many tables of contents for one moment", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-algebra-reference", on: "2026-12-23",
      before: "The accepted moving titles gave the reader a sense of where a section began.",
      after: "The author approved a single reference card in Isolate x. Review Lesson and Compare before extending either view.",
      reason: "Test whether comparing the two equations teaches something about division while preserving the original question and the exact place to resume.",
      source: { label: "Review Lesson and Compare", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "propose-algebra-overview-motion", on: "2026-12-23",
      before: "The outline and a nested explanation both lift a sheet. Lesson and Compare switch instantly.",
      after: "Keep the checked navigation. A proposed visual experiment would pull back to the outline and move sideways between peer views.",
      reason: "The author wants readers to feel the difference between going deeper into a claim and seeing where it fits in the whole.",
      source: { label: "Moving between a step and the whole", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-algebra-overview-motion", on: "2026-12-23",
      before: "The author liked Lesson and Compare and raised a distinction between opening a deeper explanation and seeing the whole.",
      after: "The author approved one algebra experiment. Review the title alone at the moving logarithm and the title with the equation at a settled subtraction.",
      reason: "A settled expression can identify a specific step. Showing a completed equation midway through an operation could reveal an answer too soon.",
      source: { label: "Review overview motion", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "propose-algebra-pointing", on: "2026-12-23",
      before: "The reader can find an explanation by its title or equation and return to an interrupted step.",
      after: "The proposed next step lets a learner point before knowing a symbol’s name. A future applied demonstration for Emergent Ventures would draw on the same explanations.",
      reason: "Give the learner, a second author and a potential supporter independent ways to judge understanding, reuse and the value of further work.",
      source: { label: "The demo we want", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-algebra-pointing", on: "2026-12-23",
      before: "The overview preserves the reader’s place across views.",
      after: "Review selecting a symbol in the changing equation and returning to the same moment in Isolate x.",
      reason: "A learner can recognize the mark that puzzles them before they know what to call it.",
      source: { label: "Review pointing", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-algebra-popover", on: "2026-12-23",
      before: "The first inspection replaced the lesson prose and felt like a separate tool.",
      after: "Try a brief definition near the selected mark with an optional card for its motion.",
      reason: "Keep the original question available while the reader decides whether to explore.",
      source: { label: "A definition beside the mark", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-algebra-scope", on: "2026-12-23",
      before: "The author liked opening a definition beside the symbol.",
      after: "Review moving between the base, operator and expression in that popup.",
      reason: "Readers can choose the extent of their question without filling the equation with controls.",
      source: { label: "From the base to the expression", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    },
    {
      id: "review-one-point", on: "2026-12-23",
      before: "The popup worked for the author. The controls for nested meanings proved unintuitive.",
      after: "Park those controls and review an economics question across two readings of the same material.",
      reason: "A prediction about growth gives a newcomer a reason to follow the algebra and return to a changed assumption.",
      source: { label: "One percentage point", href: "docs/project/reviews/2026-12-19-guiding-attention.md" }
    }
  ]
};
