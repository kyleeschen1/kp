import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { checkBayesDraft } from "../src/experiments/bayesian-reasoning/draft.ts";
import { renderBayesCardRevision } from "../src/experiments/bayesian-reasoning/page.ts";
import { projectBayesLessonViews } from "../src/experiments/bayesian-reasoning/lesson-views.ts";
import { compileBayesPublication } from "../scripts/build-bayesian-edition.ts";
import { beforeKatex018 } from "./helpers/bayes-card-compatibility.ts";

test("shared lesson assembly preserves both pre-cleanup authored card and edition bytes", () => {
  const cases = [
    ["r4b-spam-filter.bayes.json",
      "a9f0e06f863fceb36a2dc56edcad99349e276ce83cda9c96d498f7e671e563ab", "abde844df42121cbd4599fec60a48b095b4a7e7bdcffad243470015b44b402d3",
      "5ad4b178ead736b5be4e7c6fd6535099b06b9537af87651e2bb1484e1c0fe165", "89ba4b7e2ce8a0f4bbad1c447ad08edb831aa809d53bb66bcd443fd9cccbf76d"],
    ["r4b-urn-explanation.bayes.json",
      "adac6255aea3e820e1bf36e4f357b8fa82284e426b1bdbed8f49421450903a53", "383dedf79d21e4df837c87bc1c84f3ed1d3db8ee4f2d5437821aa6bc16506116",
      "25a9538bb50bf7c29f4e034d46250983ba6dd66521f37b193ff11c1aa9e445b4", "6c93490371786a3780b8eba6a5789178378df2e29714fa9aabd0d4bdaaf1c6c4"]
  ] as const;
  const hash = (text: string) => createHash("sha256").update(text).digest("hex");
  for (const [file, cardHash, publicationHash, priorCard, priorPublication] of cases) {
    const json = readFileSync(`content/authoring/${file}`, "utf8"), result = checkBayesDraft(json);
    assert.equal(result.status, "compiled");
    const card = renderBayesCardRevision(result.draft);
    const edition = compileBayesPublication(json, file);
    assert.equal(hash(card), cardHash);
    assert.equal(hash(JSON.stringify(edition)), publicationHash);
    assert.equal(hash(beforeKatex018(card)), priorCard);
    // Reconstruct the former edition from the new one. Only the math engine,
    // its two renamed classes and the resulting payload checksum may differ.
    const payload = { ...edition.payload, reading: { ...edition.payload.reading, html: beforeKatex018(edition.payload.reading.html) } };
    const prior = { ...edition, math: { ...edition.math, engineVersion: "0.17.0" },
      payloadSha256: "sha256:" + hash(JSON.stringify(payload)), payload };
    assert.equal(hash(JSON.stringify(prior)), priorPublication);
    const views = projectBayesLessonViews(result.draft);
    for (const view of [views.full, views.compact, views.context, ...views.prompts]) assert.equal(view.revisionId, result.draft.revisionId);
    assert.throws(() => projectBayesLessonViews({ ...result.draft }), /Compile the source/);
  }
});

test("editorial fact ownership does not import SVG paint", () => {
  for (const file of ["editorial-binding.ts", "context-facts.ts", "display-units.ts"])
    assert.doesNotMatch(readFileSync(`src/experiments/bayesian-reasoning/${file}`, "utf8"), /from ["']\.\/tree-(?:svg|frame)\.ts/);
});
