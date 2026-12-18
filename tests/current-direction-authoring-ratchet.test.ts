import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

// Keep the entrypoints short while requiring their direct links to the
// preserved commitments. Archived queues have no execution authority.
async function withHistory(name: "roadmap" | "strategy") {
  const current = await readFile(`docs/project/${name}.md`, "utf8");
  const archive = `${name}.history-2026-11-08.md`;
  assert.ok(current.includes(`](${archive})`), `Keep ${archive} reachable from ${name}`);
  return { current, history: await readFile(`docs/project/${archive}`, "utf8") };
}

const focusDeckDecision =
  "2026-08-29-focus-deck-initial-portable-figure-priority.md";
const focusDeckReview =
  "2026-08-29-supply-tax-focus-deck-long-loop-proposal.md";
const stateDecision =
  "2026-09-02-persistent-semantic-state-architecture-direction.md";
const stateProposal =
  "2026-09-02-persistent-semantic-state-foundation-long-loop-proposal.md";

test("roadmap-selected delivery preserves semantic-state authority and Focus Deck", async () => {
  const [
    { current: roadmap, history },
    semanticStateThread,
    focusDeckThread,
    catalogueThread,
    nextActions,
    entrypoint,
    focusDecision,
    focusReview,
    semanticStateDecision,
    semanticStateProposal
  ] =
    await Promise.all([
    withHistory("roadmap"),
    readFile("docs/project/threads/typed-semantic-authoring-framework.md", "utf8"),
    readFile("docs/project/threads/focus-deck.md", "utf8"),
    readFile("docs/project/threads/animation-catalogue.md", "utf8"),
    readFile("docs/project/next-actions.md", "utf8"),
    readFile("docs/project/authoring/llm-generation-entrypoint.md", "utf8"),
    readFile(`docs/project/decisions/${focusDeckDecision}`, "utf8"),
    readFile(`docs/project/reviews/${focusDeckReview}`, "utf8"),
    readFile(`docs/project/decisions/${stateDecision}`, "utf8"),
    readFile(`docs/project/reviews/${stateProposal}`, "utf8")
  ]);

  // A completed foundation remains authority, not a permanently active queue.
  // Follow the canonical routing field so accepted product pivots do not have
  // to falsify roadmap state just to satisfy this preservation test.
  const activePath = /^Active Thread: `(threads\/[a-z0-9-]+\.md)`$/m.exec(roadmap)?.[1];
  assert.ok(activePath, "Roadmap must select one repo-owned active thread");
  const activeThread = await readFile(`docs/project/${activePath}`, "utf8");
  assert.match(activeThread, /^Status: active\b/m);
  const currentQueue = nextActions.split(/^## Current Queue\s*$/m)[1]?.split(/^## /m)[0] ?? "";
  assert.ok(currentQueue.includes(activePath), "Current queue must retain the roadmap-selected thread, not only its history");
  assert.match(history, /Supporting Threads:[\s\S]*`threads\/focus-deck\.md`/);
  assert.match(history, new RegExp(stateDecision.replaceAll(".", "\\.")));
  assert.match(history, /flashcard capability remains preserved/i);
  assert.match(semanticStateThread,
    /Accepted Semantic State Architecture Direction/);
  assert.match(semanticStateThread, /unit-scalar helper/i);
  assert.match(semanticStateThread, /nonvisual persistent[\s\S]{0,80}snapshot/i);
  assert.match(focusDeckThread,
    /animation\.algebra\.log-product\.equivalence-frame/);
  assert.match(focusDeckThread, /supply-tax caller/i);
  assert.match(focusDeckThread, /P_D = 12 - Q/);
  assert.match(focusDeckThread, /Flashcards remain a sibling projection/i);
  assert.match(focusDeckThread, /no new[\s\S]*animation clock/i);
  assert.match(catalogueThread, /Status: supporting/i);
  assert.match(catalogueThread, /indefinite-integration power-rule exemplar/i);
  assert.match(nextActions, /approved persistent semantic state foundation/i);
  assert.match(nextActions, /mandatory\s+authoring\/API and visual checkpoint G2/i);
  assert.match(nextActions, /Routine nonvisual preapproval does not waive G2/);
  assert.match(nextActions, /run-contract\.kp\.structural-authoring-canonical-tax-v2/);
  assert.match(nextActions, /G3 is now accepted/);
  assert.match(nextActions, /does not itself authorize a merge/);
  assert.match(nextActions, /No implementation queue is\s+newly authorized by closeout/);
  assert.match(nextActions, /Focus Deck remains preserved/i);
  assert.match(focusDecision, /The Focus Deck is a projection/i);
  assert.match(focusDecision, /existing `kp\.article-deck\.v1` derivation/i);
  assert.match(focusReview, /graph geometry[\s\S]*economic truth/i);
  assert.match(focusReview, /human visual checkpoint/i);
  assert.match(semanticStateDecision, /explicit nonvisual persistent snapshot/i);
  assert.match(semanticStateProposal, /30-slice,[\s\S]*nonvisual foundation/i);
  assert.match(semanticStateProposal, /Always stop at `HUMAN_CHECKPOINT`/);
  assert.match(entrypoint, /Minimal Successful Construction/);
  assert.match(entrypoint, /canonical-animation-public-api\.ts/);
  assert.match(entrypoint, /\{ request, authority \}/);
  assert.doesNotMatch(
    entrypoint,
    /Propose a new semantic animation \| `kp\.llm-animation-draft\.v2`/
  );
  assert.match(entrypoint, /There is not yet a universal arbitrary-source code-animation generator/i);
  assert.match(entrypoint, /typed gap/i);
});

test("supporting threads cannot restart deferred tutorial or runtime work", async () => {
  const [tutorial, runtime, attention] = await Promise.all([
    readFile("docs/project/threads/cross-domain-tutorial-platform.md", "utf8"),
    readFile("docs/project/threads/semantic-runtime.md", "utf8"),
    readFile("docs/project/threads/explanation-attention.md", "utf8")
  ]);

  assert.match(tutorial.slice(0, tutorial.indexOf("## Goal")), /deferred/i);
  assert.doesNotMatch(
    tutorial.slice(0, tutorial.indexOf("## Goal")),
    /Current Next Action: Build botanical Lisp/
  );
  assert.match(runtime.slice(0, runtime.indexOf("## Goal")), /TypeScript caller/);
  const attentionDirection = attention.slice(0, attention.indexOf("## Goal"));
  assert.match(attentionDirection, /broader lane paused/);
  assert.match(attentionDirection, /active gradient delivery, not a parallel queue/);
  assert.match(attentionDirection, /2026-09-10-gradient-contour-delivery-proposal\.md/);
});

test("authoring integration executes only its explicitly approved contract", async () => {
  const decisionName =
    "2026-09-05-authoring-integration-priority-and-sequence.md";
  const proposalName =
    "2026-09-05-authoring-integration-market-preview-long-loop-proposal.md";
  const [{ history: roadmap }, thread, nextActions, { history: strategy }, entrypoint, decision, proposal] =
    await Promise.all([
      withHistory("roadmap"),
      readFile("docs/project/threads/typed-semantic-authoring-framework.md", "utf8"),
      readFile("docs/project/next-actions.md", "utf8"),
      withHistory("strategy"),
      readFile("docs/project/authoring/llm-generation-entrypoint.md", "utf8"),
      readFile(`docs/project/decisions/${decisionName}`, "utf8"),
      readFile(`docs/project/reviews/${proposalName}`, "utf8")
    ]);

  // Accepted strategy must be recoverable without treating proposed APIs as shipped.
  for (const source of [roadmap, thread, nextActions, strategy, entrypoint]) {
    assert.ok(source.includes(decisionName));
  }
  for (const source of [roadmap, thread, nextActions]) {
    assert.ok(source.includes(proposalName));
  }
  assert.match(decision, /Status: ACCEPTED DIRECTION/);
  assert.match(strategy, /authoring-first architecture integration/);
  assert.match(entrypoint, /active thread named by that roadmap/);
  assert.match(entrypoint, /bounded market source\/Article\/preview integration is implemented/);
  assert.match(entrypoint, /not universal public generation APIs/);
  assert.match(entrypoint, /authoring-round-trip-packet\.md/);
  assert.match(decision, /does not gate this\s+architecture integration sequence/);
  assert.match(decision, /Generic state updates do not establish mathematical equivalence/);
  assert.match(decision, /checking|comparison is insufficient/);
  assert.match(decision, /reject cohorts larger than two/);
  assert.match(proposal, /Status: APPROVED; exact 28-slice execution authorized/);
  assert.match(proposal, /Executable contract: Theseus owns live status/);
  assert.match(proposal, /same revision\/frame/);
  assert.match(proposal, /mandatory HUMAN_CHECKPOINT/);

  const sliceNumbers = [...proposal.matchAll(/^\| (\d{2}) \|/gm)]
    .map((match) => Number(match[1]));
  assert.deepEqual(sliceNumbers, Array.from({ length: 28 }, (_, index) => index + 1));
});
