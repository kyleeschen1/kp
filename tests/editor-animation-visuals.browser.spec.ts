import { expect, test } from "@playwright/test";
import { KP_MATRIX_LINEAR_MAP_DURATION_MS } from "../src/animation/matrix-linear-map-pacing.ts";
import { writeKpInternalStudioView } from "../src/editor/internal-studio-route.ts";
import { equationAnimationConformanceBaseline } from "./fixtures/equation-animation-conformance-baseline.ts";
import { kpEquationVisualMotifConformanceFixture } from "../src/rendering/equation-visual-motif-conformance.ts";
import {
  evaluateKpMaterialContinuityQuality,
  kpDefaultMaterialContinuityQualityBudgets
} from "../src/animation/material-continuity-quality.ts";
import {
  kpRadicalConventionalMorphProfile
} from "../src/animation/radical-morph-profile.ts";
import {
  kpRadicalNativeSettlementGeometryTolerancePx
} from "../src/animation/radical-native-settlement.ts";

// Bare / is the catalogue. These checks need the editor's picker and controls.
const editorUrl = "/" + writeKpInternalStudioView("", "editor");

test("selected editor animation controls play, pause, seek, step, rewind, and reset", async ({
  page
}) => {
  await page.goto(editorUrl);

  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const diagnostics = page.locator("[data-kp-editor-animation-diagnostics]");

  await expect(player).toHaveAttribute("data-kp-editor-animation-hydrated", "true");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-surface-hydrated",
    "true"
  );
  await expect(player.locator('[data-kp-editor-animation-surface-slot="equation"]'))
    .toHaveAttribute("data-kp-editor-animation-adapter-status", "ready");
  await expect(player.locator('[data-kp-editor-animation-surface-slot="equation"]'))
    .toHaveAttribute(
      "data-kp-editor-animation-adapter-id",
      "editor-animation-surface.equation.katex"
    );
  await expect(player.locator("[data-kp-editor-equation-stage] .katex").first())
    .toBeVisible();
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-diagnostics-hydrated",
    "true"
  );
  await expect(player).toHaveAttribute("data-kp-editor-animation-status", "idle");
  await expect(player.getByRole("button", { name: "Pause animation" })).toBeDisabled();

  await player.getByRole("button", { name: "Play animation" }).click();
  await expect(player).toHaveAttribute("data-kp-editor-animation-status", "playing");
  await expect.poll(async () => Number(await scrubber.inputValue())).toBeGreaterThan(0.03);

  await player.getByRole("button", { name: "Pause animation" }).click();
  await expect(player).toHaveAttribute("data-kp-editor-animation-status", "paused");
  const pausedProgress = Number(await scrubber.inputValue());
  await page.waitForTimeout(80);
  expect(Number(await scrubber.inputValue())).toBeCloseTo(pausedProgress, 5);

  await scrubber.fill("0.5");
  await expect(player).toHaveAttribute("data-kp-editor-animation-progress", "0.5");
  await expect(player.locator("[data-kp-editor-animation-progress-label]")).toHaveText("50%");
  await expect(diagnostics.locator("[data-kp-editor-animation-diagnostics-progress]"))
    .toHaveText("50%");
  await expect(diagnostics).toHaveAttribute("data-kp-editor-animation-direction", "forward");
  await expect(diagnostics.locator("[data-kp-editor-animation-diagnostics-active-transformations]"))
    .toHaveText("1");
  const equationStage = player.locator("[data-kp-editor-equation-stage]");
  await expect(equationStage).toHaveAttribute(
    "data-kp-editor-equation-phase-id",
    /\.forward\.1$/
  );
  await expect(equationStage.locator("[data-kp-editor-equation-source]"))
    .toHaveCSS("opacity", "1");
  await expect(equationStage.locator("[data-kp-editor-equation-target]"))
    .toHaveCSS("opacity", "1");
  const semanticTransition = equationStage.locator(
    "[data-kp-editor-equation-transition-id]"
  );
  await expect(semanticTransition)
    .toHaveAttribute("data-kp-editor-equation-semantic-motion", "active");
  await expect(semanticTransition)
    .toHaveAttribute("data-kp-editor-equation-semantic-progress", "0.5");
  await expect(semanticTransition)
    .toHaveAttribute("data-kp-editor-equation-motion-plan-id", /transition\.0$/);
  await expect(semanticTransition)
    .toHaveAttribute("data-kp-editor-equation-layout-plan-revision", "0");
  await expect(semanticTransition)
    .toHaveAttribute("data-kp-editor-equation-path-plan-count", /[1-9]/);
  await expect(semanticTransition)
    .toHaveAttribute("data-kp-editor-equation-semantic-next-checkpoint", /semantic-checkpoint/);
  await equationStage.evaluate((element) => {
    element.dataset["kpBrowserPersistentStageProbe"] = "mounted";
  });
  const initialMotionPlanId = await semanticTransition.getAttribute(
    "data-kp-editor-equation-motion-plan-id"
  );
  await player.locator("[data-kp-editor-animation-authoring-controls] summary").click();
  const regeneration = page.evaluate(() => new Promise((resolve) => {
    document.addEventListener("kp-editor-animation-regeneration-request", (event) => {
      resolve((event as CustomEvent).detail);
    }, { once: true });
  }));
  await player.locator('[data-kp-animation-authoring-control="path-preference"]')
    .selectOption("arc-below");
  expect(await regeneration).toMatchObject({
    kind: "editor-animation-regeneration-request",
    animationId: "animation.linear-solve.solve-x",
    authoringRevision: 1,
    presentation: { pathPreference: "arc-below" }
  });
  await expect(player).toHaveAttribute("data-kp-editor-animation-authoring-revision", "1");
  await expect(player).toHaveAttribute("data-kp-editor-animation-motion-plan-invalidated", "false");
  await expect(semanticTransition).toHaveAttribute(
    "data-kp-editor-equation-authoring-revision",
    "1"
  );
  expect(await semanticTransition.getAttribute("data-kp-editor-equation-motion-plan-id"))
    .not.toBe(initialMotionPlanId);
  await expect(equationStage).toHaveAttribute(
    "data-kp-browser-persistent-stage-probe",
    "mounted"
  );
  await expect(
    equationStage.locator(
      '[data-kp-equation-material-owner-id="linear-solve.lhs.plus3"]'
    )
  ).toHaveCSS("opacity", "1");
  await expect(equationStage.locator("[data-kp-editor-equation-transition-id]"))
    .toHaveAttribute("data-kp-editor-equation-motif", "cancelation");
  await expect(equationStage.locator("[data-kp-editor-equation-motif-label]"))
    .toHaveText("cancelation");
  await expect(equationStage.locator("[data-kp-editor-equation-focus-token]"))
    .toHaveCount(2);
  const solveSequence = equationStage.locator("[data-kp-editor-solve-x-sequence]");
  await expect(solveSequence).toBeVisible();
  await expect(solveSequence.locator("[data-kp-editor-solve-x-step]"))
    .toHaveCount(4);
  await expect(solveSequence.locator('[aria-current="step"]')).toContainText("3");

  await player.getByRole("button", { name: "Step animation forward" }).click();
  expect(Number(await scrubber.inputValue())).toBeGreaterThan(0.5);

  await player.getByRole("button", { name: "Rewind animation" }).click();
  await expect(player).toHaveAttribute("data-kp-editor-animation-direction", "rewind");
  await expect(player).toHaveAttribute("data-kp-editor-animation-status", "playing");
  await expect(diagnostics).toHaveAttribute("data-kp-editor-animation-direction", "rewind");

  await player.getByRole("button", { name: "Reset animation" }).click();
  await expect(player).toHaveAttribute("data-kp-editor-animation-direction", "forward");
  await expect(player).toHaveAttribute("data-kp-editor-animation-status", "idle");
  await expect(scrubber).toHaveValue("0");
  await expect(player.locator("[data-kp-editor-equation-stage]"))
    .toHaveAttribute("data-kp-browser-persistent-stage-probe", "mounted");
});

test("accessible animation presentations share semantic checkpoints and keyboard transport", async ({ page }) => {
  await page.goto(`${editorUrl}&animation=editor-animation.animation.generated.substitute-three`);
  const player = page.locator("[data-kp-editor-animation-player]");
  const presentation = player.locator("[data-kp-editor-animation-accessibility-control]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const transition = player.locator("[data-kp-editor-equation-transition-id]");

  await expect(presentation).toHaveValue("full-motion");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-accessibility-preference",
    "full-motion"
  );
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-accessibility-mode",
    "full-motion"
  );

  await presentation.selectOption("reduced-motion");
  await expect(player).toHaveAttribute("data-kp-editor-animation-accessibility-mode", "reduced-motion");
  await scrubber.fill("0.58");
  await expect(transition).toHaveAttribute("data-kp-editor-equation-accessibility-mode", "reduced-motion");
  await expect(transition).not.toHaveAttribute("data-kp-editor-equation-semantic-progress", "0.58");

  await presentation.selectOption("narrated");
  await scrubber.fill("0.58");
  await expect(player.locator("[data-kp-editor-animation-narration]"))
    .not.toHaveText("Animation checkpoint");

  await presentation.selectOption("static");
  await expect(player.getByRole("button", { name: "Play animation" })).toBeDisabled();

  await presentation.selectOption("full-motion");
  await player.focus();
  await page.keyboard.press("Home");
  await expect(scrubber).toHaveValue("0");
  await page.keyboard.press("ArrowRight");
  expect(Number(await scrubber.inputValue())).toBeGreaterThan(0);
  await page.keyboard.press("End");
  await expect(scrubber).toHaveValue("1");
  await page.keyboard.press("r");
  await expect(player).toHaveAttribute("data-kp-editor-animation-direction", "rewind");
});

test("gestalt style switching preserves semantic progress and the mounted equation stage", async ({
  page
}) => {
  await page.goto(editorUrl);
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const style = player.locator(
    "[data-kp-editor-animation-gestalt-style-control]"
  );
  const stage = player.locator("[data-kp-editor-equation-stage]");
  const diagnostics = player.locator(
    "[data-kp-editor-animation-gestalt-diagnostics]"
  );

  await scrubber.fill("0.43");
  await stage.evaluate((element) => {
    element.dataset["kpGestaltPersistentStageProbe"] = "mounted";
  });
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-gestalt-selected-style",
    "kp.organic-subtle@1.0.0"
  );
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-choreography-plan-id",
    /^choreography\./
  );
  await expect(diagnostics.locator("[data-kp-editor-gestalt-envelope-phase]"))
    .toContainText(/orient|reflow|act|settle|release/);
  await expect(diagnostics.locator("[data-kp-editor-gestalt-salience]"))
    .toContainText(/nodes/);
  await expect(diagnostics.locator("[data-kp-editor-gestalt-traversal]"))
    .not.toHaveText("pending");
  await expect(diagnostics.locator("[data-kp-editor-gestalt-capabilities]"))
    .toContainText("compatible");
  await expect(diagnostics.locator("[data-kp-editor-design-strategy]"))
    .toContainText("operation-specific");
  await expect(diagnostics.locator("[data-kp-editor-design-issues]"))
    .toHaveText("none");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-continuity-mode",
    "persistent-owners"
  );
  await expect(diagnostics.locator("[data-kp-editor-continuity-ownership]"))
    .toContainText(/owners · \d+ motion identities/);
  await expect(diagnostics.locator("[data-kp-editor-continuity-bundle]"))
    .toHaveText("none");
  await expect(diagnostics.locator("[data-kp-editor-continuity-eligibility]"))
    .toContainText("continuants");
  const organicRealization = await stage
    .locator("[data-kp-motion-id]")
    .evaluateAll((tokens) => tokens.slice(0, 8).map((token) => ({
      translate: (token as HTMLElement).style.translate,
      scale: (token as HTMLElement).style.scale,
      typography: (token as HTMLElement).dataset["kpEditorKatexTypography"],
      realization:
        (token as HTMLElement).dataset["kpEditorGestaltTokenRealization"]
    })));

  await style.selectOption("kp.restrained-editorial@1.0.0");
  await expect(scrubber).toHaveValue("0.43");
  await expect(player).toHaveAttribute("data-kp-editor-animation-status", "paused");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-gestalt-selected-style",
    "kp.restrained-editorial@1.0.0"
  );
  await expect(stage).toHaveAttribute(
    "data-kp-gestalt-persistent-stage-probe",
    "mounted"
  );
  await expect(stage).toHaveAttribute(
    "data-kp-editor-equation-gestalt-style",
    "kp.restrained-editorial@1.0.0"
  );
  await expect(diagnostics.locator("[data-kp-editor-gestalt-selected-style]"))
    .toHaveText("kp.restrained-editorial@1.0.0");
  await expect(diagnostics.locator("[data-kp-editor-gestalt-resolved-chain]"))
    .toContainText("kp.restrained-editorial@1.0.0");
  const restrainedRealization = await stage
    .locator("[data-kp-motion-id]")
    .evaluateAll((tokens) => tokens.slice(0, 8).map((token) => ({
      translate: (token as HTMLElement).style.translate,
      scale: (token as HTMLElement).style.scale,
      typography: (token as HTMLElement).dataset["kpEditorKatexTypography"],
      realization:
        (token as HTMLElement).dataset["kpEditorGestaltTokenRealization"]
    })));
  expect(organicRealization.every((token) =>
    token.typography === "rigid" &&
    (token.translate === "0px" || token.translate === "0px 0px") &&
    token.scale === "1"
  )).toBe(true);
  expect(restrainedRealization.map(({ realization: _realization, ...pose }) => pose))
    .toEqual(
      organicRealization.map(({ realization: _realization, ...pose }) => pose)
    );
  expect(new Set(
    restrainedRealization.map((token) => token.realization)
  )).not.toEqual(
    new Set(organicRealization.map((token) => token.realization))
  );
});

test("design diagnostics distinguish promoted motion from incomplete succession", async ({
  page
}) => {
  await page.goto(editorUrl);
  const selector = page.locator('[data-action="set-editor-animation"]');
  const player = page.locator("[data-kp-editor-animation-player]");
  const diagnostics = player.locator(
    "[data-kp-editor-animation-gestalt-diagnostics]"
  );

  await selector.selectOption(
    "editor-animation.sample.animation.derivative-rules.basic"
  );
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  await scrubber.fill("0.4");
  await expect(diagnostics.locator("[data-kp-editor-design-strategy]"))
    .toHaveText("operation-specific · derivative-power");
  await expect(diagnostics.locator("[data-kp-editor-design-issues]"))
    .toHaveText("none");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-design-issue-codes",
    ""
  );
  await expect(diagnostics.locator("[data-kp-editor-gestalt-envelope-phase]"))
    .not.toHaveText("unavailable");
  await expect(diagnostics.locator("[data-kp-editor-gestalt-salience]"))
    .toContainText("4 nodes · 2 transfers");
  await expect(diagnostics.locator("[data-kp-editor-gestalt-traversal]"))
    .toContainText("symmetric · 3 ranks");

  await selector.selectOption(
    "editor-animation.sample.animation.radical-rewrite.square-root-as-power"
  );
  await player.locator('[data-action="seek-editor-animation"]').fill("0.25");
  await expect(diagnostics.locator("[data-kp-editor-design-strategy]"))
    .toHaveText("operation-specific · radical-corner-transfer");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-design-issue-codes",
    ""
  );
  await expect(diagnostics.locator("[data-kp-editor-design-issues]"))
    .toHaveText("none");
});

test("promoted calculus rules expose live envelope and salience diagnostics", async ({
  page
}) => {
  await page.goto(editorUrl);
  const selector = page.locator('[data-action="set-editor-animation"]');
  const cases = [
    [
      "editor-animation.animation.generated.calculus.derivative.sum-rule-polynomial",
      "0.25",
      "copy-fan-out"
    ],
    [
      "editor-animation.animation.generated.calculus.derivative.sum-rule-polynomial",
      "0.75",
      "merge-fan-in"
    ],
    [
      "editor-animation.animation.generated.calculus.integral.power-rule-quadratic",
      "0.25",
      "copy-fan-out"
    ],
    [
      "editor-animation.animation.generated.calculus.integral.power-rule-quadratic",
      "0.75",
      "merge-fan-in"
    ]
  ] as const;

  for (const [animationId, progress, motif] of cases) {
    await selector.selectOption(animationId);
    const player = page.locator("[data-kp-editor-animation-player]");
    await player.locator('[data-action="seek-editor-animation"]').fill(progress);
    const diagnostics = player.locator(
      "[data-kp-editor-animation-gestalt-diagnostics]"
    );
    await expect(diagnostics.locator("[data-kp-editor-design-strategy]"))
      .toHaveText(`operation-specific · ${motif}`);
    await expect(diagnostics.locator("[data-kp-editor-design-issues]"))
      .toHaveText("none");
    await expect(diagnostics.locator("[data-kp-editor-gestalt-envelope-phase]"))
      .not.toHaveText("unavailable");
    await expect(diagnostics.locator("[data-kp-editor-gestalt-salience]"))
      .not.toHaveText("unavailable");
    await expect(diagnostics.locator("[data-kp-editor-gestalt-traversal]"))
      .toContainText("execution · 1 ranks");
  }
});

test("elevated focus adds depth without changing token x/y motion or layout", async ({
  page
}) => {
  await page.goto(editorUrl);
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const focusControl = player.locator(
    "[data-kp-editor-animation-focus-experiment-control]"
  );
  const stage = player.locator("[data-kp-editor-equation-stage]");

  await scrubber.fill("0.43");
  const focusToken = stage.locator(".kp-focus-group").first();
  await expect(focusToken).toBeVisible();
  const flatGeometry = await focusToken.evaluate((element) => ({
    left: (element as HTMLElement).offsetLeft,
    top: (element as HTMLElement).offsetTop,
    xYTransform: (element as HTMLElement).style.transform
  }));
  await stage.evaluate((element) => {
    element.dataset["kpFocusPersistentStageProbe"] = "mounted";
  });

  await focusControl.selectOption("elevated");
  await expect(scrubber).toHaveValue("0.43");
  await expect(stage).toHaveAttribute(
    "data-kp-focus-persistent-stage-probe",
    "mounted"
  );
  await expect(stage).toHaveAttribute(
    "data-kp-editor-equation-focus-experiment",
    "elevated"
  );
  await expect(focusToken).toHaveAttribute("data-kp-focus-profile", "elevated");
  const elevatedGeometry = await focusToken.evaluate((element) => ({
    left: (element as HTMLElement).offsetLeft,
    top: (element as HTMLElement).offsetTop,
    xYTransform: (element as HTMLElement).style.transform,
    transform: getComputedStyle(element).transform
  }));
  expect(elevatedGeometry.left).toBe(flatGeometry.left);
  expect(elevatedGeometry.top).toBe(flatGeometry.top);
  expect(elevatedGeometry.xYTransform).toBe(flatGeometry.xYTransform);
  expect(elevatedGeometry.transform).not.toBe("none");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-focus-xy-invariant",
    "true"
  );
  await expect(player.locator("[data-kp-editor-focus-invariance]"))
    .toHaveText("pass · same x/y path");

  await focusControl.selectOption("no-depth");
  await expect(scrubber).toHaveValue("0.43");
  await expect(stage).toHaveAttribute(
    "data-kp-editor-equation-focus-experiment",
    "no-depth"
  );
  const noDepthGeometry = await focusToken.evaluate((element) => ({
    left: (element as HTMLElement).offsetLeft,
    top: (element as HTMLElement).offsetTop,
    xYTransform: (element as HTMLElement).style.transform,
    z: (element as HTMLElement).style.getPropertyValue("--kp-focus-z"),
    scale: (element as HTMLElement).style.getPropertyValue("--kp-focus-scale")
  }));
  expect(noDepthGeometry).toMatchObject({
    left: flatGeometry.left,
    top: flatGeometry.top,
    xYTransform: flatGeometry.xYTransform,
    z: "0px",
    scale: "1"
  });
});

test("editor animation player disposes cleanly across selection and dashboard rerenders", async ({
  page
}) => {
  await page.goto(editorUrl);

  let player = page.locator("[data-kp-editor-animation-player]");
  const initialDescriptorId = await player.getAttribute(
    "data-kp-editor-animation-descriptor-id"
  );
  await player.getByRole("button", { name: "Play animation" }).click();
  await expect(player).toHaveAttribute("data-kp-editor-animation-status", "playing");

  await page.locator('[data-action="set-editor-animation"]').selectOption({ index: 1 });
  player = page.locator("[data-kp-editor-animation-player]");
  await expect(player).toHaveAttribute("data-kp-editor-animation-status", "idle");
  await expect(player).toHaveAttribute("data-kp-editor-animation-progress", "0");
  expect(await player.getAttribute("data-kp-editor-animation-descriptor-id"))
    .not.toBe(initialDescriptorId);

  await player.getByRole("button", { name: "Play animation" }).click();
  await page.getByRole("button", { name: "Project Dashboard" }).click();
  await expect(page.locator("[data-kp-editor-animation-player]")).toHaveCount(0);

  await page.getByRole("button", { name: "Back to Editor" }).click();
  player = page.locator("[data-kp-editor-animation-player]");
  await expect(player).toHaveAttribute("data-kp-editor-animation-status", "idle");
  await expect(player).toHaveAttribute("data-kp-editor-animation-progress", "0");
});

test("every solve-x descriptor route uses the same visible shared player", async ({
  page
}) => {
  await page.goto(editorUrl);

  const descriptorIds = [
    "editor-animation.animation.linear-solve.solve-x",
    "editor-animation.sample.animation.solve-x.both-sides",
    "editor-animation.sample.animation.solve-x.cancel-additive-inverses"
  ];

  for (const descriptorId of descriptorIds) {
    await page.locator('[data-action="set-editor-animation"]').selectOption(descriptorId);
    const player = page.locator("[data-kp-editor-animation-player]");
    await expect(player).toHaveAttribute(
      "data-kp-editor-animation-descriptor-id",
      descriptorId
    );
    await expect(player).toHaveAttribute(
      "data-kp-editor-animation-id",
      "animation.linear-solve.solve-x"
    );
    await expect(player.locator("[data-kp-editor-solve-x-sequence]")).toBeVisible();

    await player.locator('[data-action="seek-editor-animation"]').fill("1");
    await expect(player.locator("[data-kp-editor-equation-target]")).toContainText("x=4");
    await expect(player.locator("[data-kp-editor-equation-target]")).toHaveCSS(
      "opacity",
      "1"
    );
  }
});

test("linear-rearrangement choreography reserves, cancels, derives, recognizes, and releases", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.animation.linear-solve.solve-x"
  );

  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");
  const materialLayer = stage.locator(
    "[data-kp-editor-equation-material-layer]"
  );
  await stage.evaluate((element) => {
    element.dataset["kpLinearRearrangementStageProbe"] = "persistent";
  });
  await materialLayer.evaluate((element) => {
    element.dataset["kpMaterialLayerProbe"] = "persistent";
  });

  await scrubber.fill("0.1");
  let transition = player.locator("[data-kp-editor-equation-transition-id]");
  const leftInverse = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*="after-subtract.lhs.minus3"]'
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-linear-rearrangement",
    "balanced-introduction"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-choreography-phase",
    "reflow"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-active-subgraph-nodes",
    /reserve-space.*move-continuants/
  );
  expect(Number(await transition.getAttribute(
    "data-kp-editor-equation-reservation-progress"
  ))).toBeLessThan(1);
  await expect(leftInverse).toHaveCSS("opacity", "0");
  await expect(materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.lhs.x"]'
  )).toHaveCSS("opacity", "1");

  await scrubber.fill("0.14");
  expect(Number(await transition.getAttribute(
    "data-kp-editor-equation-reservation-progress"
  ))).toBeGreaterThan(0.95);
  expect(Number(await materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.lhs.minus3"]'
  ).evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeGreaterThan(0);
  const xMaterialOwner = materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.lhs.x"]'
  );
  const leftInverseMaterialOwner = materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.lhs.minus3"]'
  );
  await expect(xMaterialOwner).toHaveCount(1);
  await expect(leftInverseMaterialOwner).toHaveCount(1);
  await xMaterialOwner.evaluate((element) => {
    element.dataset["kpMaterialOwnerProbe"] = "same-owner";
  });
  await leftInverseMaterialOwner.evaluate((element) => {
    element.dataset["kpMaterialOwnerProbe"] = "same-introduced-owner";
  });

  await scrubber.fill("0.5");
  transition = player.locator("[data-kp-editor-equation-transition-id]");
  const plusThree = materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.lhs.plus3"]'
  );
  const minusThree = materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.lhs.minus3"]'
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-linear-rearrangement",
    "cancel-additive-inverses"
  );
  await expect(materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.lhs.x"]'
  )).toHaveAttribute("data-kp-material-owner-probe", "same-owner");
  await expect(materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.lhs.minus3"]'
  )).toHaveAttribute(
    "data-kp-material-owner-probe",
    "same-introduced-owner"
  );
  const typography = await stage.evaluate((element) => {
    const owner = element.querySelector<HTMLElement>(
      '[data-kp-equation-material-owner-id="linear-solve.lhs.x"]'
    )!;
    const native = [...element.querySelectorAll<HTMLElement>(
      '[data-kp-motion-id$=".lhs.x"]'
    )].find((token) =>
      token.closest("[data-kp-editor-equation-source]") !== null
    )!;
    const ownerGlyph =
      owner.querySelector<HTMLElement>(".mathnormal, .mord") ??
      owner.firstElementChild as HTMLElement;
    const nativeGlyph =
      native.querySelector<HTMLElement>(".mathnormal, .mord") ??
      native;
    const ownerStyle = getComputedStyle(ownerGlyph);
    const nativeStyle = getComputedStyle(nativeGlyph);
    return {
      ownerFamily: ownerStyle.fontFamily,
      nativeFamily: nativeStyle.fontFamily,
      ownerSize: Number.parseFloat(ownerStyle.fontSize),
      nativeSize: Number.parseFloat(nativeStyle.fontSize)
    };
  });
  expect(typography.ownerFamily).toContain("KaTeX");
  expect(typography.ownerFamily).toBe(typography.nativeFamily);
  expect(Math.abs(typography.ownerSize - typography.nativeSize))
    .toBeLessThan(0.01);
  await scrubber.fill("0.333");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-envelope-bridge-attention",
    "transfer"
  );
  expect(Number(await transition.getAttribute(
    "data-kp-editor-equation-envelope-bridge-progress"
  ))).toBeGreaterThan(0.45);
  await scrubber.fill("0.43");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-presentation-recipe",
    "continuity-v1"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-witnessed-annihilation-active",
    "false"
  );
  await expect(transition.locator("[data-kp-editor-annihilation-witness]"))
    .toHaveCount(0);
  const previewClearance = await Promise.all([
    materialLayer.locator(
      '[data-kp-equation-material-owner-id="linear-solve.lhs.x"]'
    ),
    plusThree,
    minusThree
  ].map((locator) => locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom };
  })));
  expect(Math.max(
    previewClearance[1]!.bottom,
    previewClearance[2]!.bottom
  )).toBeLessThan(previewClearance[0]!.top + 1);
  await scrubber.fill("0.5");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-active-subgraph-nodes",
    /meet-canceling-terms.*collapse-canceling-terms/
  );
  await expect(plusThree).toHaveCSS("opacity", "1");
  await expect(minusThree).toHaveCSS("opacity", "1");
  await scrubber.fill("0.52");
  const meeting = await Promise.all([plusThree, minusThree].map((locator) =>
    locator.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, width: rect.width };
    })
  ));
  expect(Math.abs(meeting[1]!.x - meeting[0]!.x)).toBeLessThan(35);
  expect(meeting.every((pose) => pose.width > 24)).toBe(true);

  await scrubber.fill("0.56");
  expect(Number(await transition.getAttribute(
    "data-kp-editor-equation-collapse-progress"
  ))).toBeGreaterThan(0);
  expect(Number(await plusThree.evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeGreaterThan(0);
  expect(Number(await plusThree.evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeLessThan(1);
  expect(Number(await transition.getAttribute(
    "data-kp-editor-equation-persistent-reflow-progress"
  ))).toBeGreaterThan(0);
  await expect(materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.equals"]'
  )).toHaveCSS("opacity", "1");

  await scrubber.fill("0.84");
  transition = player.locator("[data-kp-editor-equation-transition-id]");
  const seven = materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.rhs.7"]'
  );
  const minus = materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.rhs.minus"]'
  );
  const subtrahend = materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.rhs.3"]'
  );
  const result = materialLayer.locator(
    '[data-kp-equation-material-owner-id="linear-solve.rhs.4"]'
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-linear-rearrangement",
    "simplify-constant-difference"
  );
  await expect(result).toHaveCSS("opacity", "0");
  await expect(seven).toHaveCSS("opacity", "1");
  await expect(minus).toHaveCSS("opacity", "1");
  await expect(subtrahend).toHaveCSS("opacity", "1");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-successor-synthesis-active",
    "false"
  );
  const operandArcs = await Promise.all([seven, minus].map((locator) =>
    locator.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return rect.top + rect.height / 2;
    })
  ));
  expect(operandArcs[0]).toBeLessThan(operandArcs[1]!);

  await scrubber.fill("0.92");
  const resultOpacity = Number(await result.evaluate(
    (element) => getComputedStyle(element).opacity
  ));
  expect(resultOpacity).toBeGreaterThan(0);
  expect(resultOpacity).toBeLessThan(1);
  expect(Number(await seven.evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeGreaterThan(0);
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-active-subgraph-nodes",
    /recognize/
  );
  const successorOverflow = await player.locator(
    "[data-kp-editor-animation-stage]"
  ).evaluate(async (animationStage) => {
    const modulePath = "/src/editor/animation-viewport-overflow.ts";
    const { measureKpAnimationViewportOverflow } = await import(modulePath) as
      typeof import("../src/editor/animation-viewport-overflow.ts");
    return measureKpAnimationViewportOverflow(animationStage as HTMLElement);
  });
  expect(successorOverflow.nestedScrollbarCount).toBe(0);

  await scrubber.fill("1");
  const nativeResult = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*="solved.rhs.4"]'
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-choreography-phase",
    "release"
  );
  await expect(nativeResult).toHaveCSS("opacity", "1");
  await expect(materialLayer.locator(
    "[data-kp-equation-material-owner-id]"
  )).toHaveCount(0);
  await expect(transition.locator("[data-kp-editor-linear-shared-shadow]"))
    .toHaveCount(0);
  await expect(transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id*="left-simplified.rhs.7"]'
  )).toHaveCSS("--kp-focus-z", "0px");
  await expect(stage).toHaveAttribute(
    "data-kp-linear-rearrangement-stage-probe",
    "persistent"
  );
  await expect(materialLayer).toHaveAttribute(
    "data-kp-material-layer-probe",
    "persistent"
  );
});

test("linear material owners survive rewind and accessibility projection", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.animation.linear-solve.solve-x"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");
  const xOwner = stage.locator(
    '[data-kp-equation-material-owner-id="linear-solve.lhs.x"]'
  );

  await scrubber.fill("0.35");
  await xOwner.evaluate((element) => {
    element.dataset["kpRewindOwnerProbe"] = "same-material";
  });
  const forwardRect = await xOwner.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.x, y: rect.y };
  });
  await player.getByRole("button", { name: "Rewind" }).click();
  await scrubber.fill("0.65");
  const reverseTransition = stage.locator(
    "[data-kp-editor-equation-transition-id]"
  );
  await expect(reverseTransition).toHaveAttribute(
    "data-kp-editor-equation-reverse-choreography",
    "introduce-neutral-pair"
  );
  await expect(reverseTransition).toHaveAttribute(
    "data-kp-editor-equation-reverse-validity",
    "authored-history-only"
  );
  await expect(player.locator("[data-kp-editor-animation-narration]"))
    .toContainText("neutral witness opens into the authored inverse pair");
  await expect(stage).toHaveAttribute(
    "data-kp-editor-equation-semantic-progress",
    "0.35"
  );
  await expect(xOwner).toHaveAttribute(
    "data-kp-rewind-owner-probe",
    "same-material"
  );
  const rewindRect = await xOwner.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.x, y: rect.y };
  });
  expect(Math.abs(rewindRect.x - forwardRect.x)).toBeLessThan(0.75);
  expect(Math.abs(rewindRect.y - forwardRect.y)).toBeLessThan(0.75);

  await player.locator(
    "[data-kp-editor-animation-accessibility-control]"
  ).selectOption("reduced-motion");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-accessibility-mode",
    "reduced-motion"
  );
  await expect(xOwner).toHaveAttribute(
    "data-kp-rewind-owner-probe",
    "same-material"
  );
});

test("linear operation boundaries satisfy material continuity budgets", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.animation.linear-solve.solve-x"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");
  const owner = stage.locator(
    '[data-kp-equation-material-owner-id="linear-solve.lhs.x"]'
  );

  const poseAt = async (progress: number) => {
    await scrubber.fill(progress.toFixed(3));
    const transition = stage.locator(
      "[data-kp-editor-equation-transition-id]"
    );
    const pose = await owner.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return {
        ownerId: element.dataset["kpEquationMaterialOwnerId"] ?? "",
        x: rect.x,
        y: rect.y
      };
    });
    return {
      ...pose,
      attention:
        await transition.getAttribute(
          "data-kp-editor-equation-envelope-bridge-attention"
        ) === null
          ? 0
          : 0.24
    };
  };

  const samples = [];
  for (const [id, boundary] of [
    ["subtract-cancel", 1 / 3],
    ["cancel-derive", 2 / 3]
  ] as const) {
    const beforePrevious = await poseAt(boundary - 0.002);
    const before = await poseAt(boundary - 0.001);
    const after = await poseAt(boundary + 0.001);
    const afterNext = await poseAt(boundary + 0.002);
    samples.push({
      id,
      stableOwnershipRequired: true,
      beforeOwnerId: before.ownerId,
      afterOwnerId: after.ownerId,
      before: {
        x: before.x,
        y: before.y,
        velocityX: before.x - beforePrevious.x,
        velocityY: before.y - beforePrevious.y,
        attention: before.attention
      },
      after: {
        x: after.x,
        y: after.y,
        velocityX: afterNext.x - after.x,
        velocityY: afterNext.y - after.y,
        attention: after.attention
      }
    });
  }
  expect(evaluateKpMaterialContinuityQuality({
    boundaries: samples
  })).toEqual([]);
});

test("linear invariants reflow monotonically with rigid KaTeX metrics", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.animation.linear-solve.solve-x"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");
  const samples: Array<{
    x: { x: number; y: number; width: number; height: number };
    equals: { x: number; y: number; width: number; height: number };
  }> = [];
  for (let progress = 0.36; progress <= 0.485; progress += 0.005) {
    await scrubber.fill(String(Number(progress.toFixed(3))));
    samples.push(await stage.evaluate((element) => {
      const pose = (ownerId: string) => {
        const owner = element.querySelector<HTMLElement>(
          `[data-kp-equation-material-owner-id="${ownerId}"]`
        )!;
        const rect = owner.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          width: rect.width,
          height: rect.height
        };
      };
      return {
        x: pose("linear-solve.lhs.x"),
        equals: pose("linear-solve.equals")
      };
    }));
  }
  const xDeltas = samples.slice(1).map(
    (sample, index) => sample.x.x - samples[index]!.x.x
  );
  const equalsDeltas = samples.slice(1).map(
    (sample, index) => sample.equals.x - samples[index]!.equals.x
  );
  expect(Math.min(...xDeltas)).toBeGreaterThanOrEqual(-0.05);
  expect(Math.max(...equalsDeltas)).toBeLessThanOrEqual(0.05);
  expect(Math.max(...xDeltas.map(Math.abs))).toBeLessThan(4);
  expect(Math.max(...equalsDeltas.map(Math.abs))).toBeLessThan(4);
  for (const key of ["x", "equals"] as const) {
    const widths = samples.map((sample) => sample[key].width);
    const heights = samples.map((sample) => sample[key].height);
    const ys = samples.map((sample) => sample[key].y);
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(0.03);
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(0.03);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.03);
  }
});

test("KaTeX typography remains rigid across semantic equation families", async ({
  page
}) => {
  await page.goto(editorUrl);
  const selector = page.locator('[data-action="set-editor-animation"]');
  for (const descriptorId of [
    "editor-animation.animation.linear-solve.solve-x",
    "editor-animation.sample.animation.radical-rewrite.square-root-as-power",
    "editor-animation.sample.animation.function-wrap.apply-f",
    "editor-animation.sample.animation.distribution.expand-a-sum",
    "editor-animation.animation.generated.linear-algebra.dot-product.three-vector"
  ]) {
    await selector.selectOption(descriptorId);
    const player = page.locator("[data-kp-editor-animation-player]");
    await player.locator('[data-action="seek-editor-animation"]').fill("0.5");
    const typography = await player.locator(
      "[data-kp-editor-equation-stage]"
    ).evaluate((stage) =>
      [...stage.querySelectorAll<HTMLElement>("[data-kp-motion-id]")]
        .filter((token) => token.closest(".katex") !== null)
        .map((token) => ({
          mode: token.dataset["kpEditorKatexTypography"],
          translate: token.style.translate,
          scale: token.style.scale
        }))
    );
    expect(typography.length).toBeGreaterThan(0);
    expect(typography.every((token) =>
      token.mode === "rigid" &&
      (token.translate === "0px" || token.translate === "0px 0px") &&
      token.scale === "1"
    )).toBe(true);
  }
});

test("persistent material clones preserve KaTeX ink overflow contracts", async ({
  page
}) => {
  await page.goto(editorUrl);
  const selector = page.locator('[data-action="set-editor-animation"]');
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");
  const readOverflowPairs = () => stage.evaluate((element) =>
    Array.from(
      element.querySelectorAll<HTMLElement>(
        "[data-kp-equation-material-owner-id]"
      )
    ).map((owner) => {
      const sourceMotionId =
        owner.dataset["kpEquationMaterialSourceMotionId"] ?? "";
      const source = element.querySelector<HTMLElement>(
        `[data-kp-motion-id="${CSS.escape(sourceMotionId)}"]`
      );
      const visual = owner.querySelector<HTMLElement>(
        ".editor-equation-stage__material-visual"
      );
      return {
        ownerId: owner.dataset["kpEquationMaterialOwnerId"] ?? "",
        sourceOverflow:
          source === null ? "missing" : getComputedStyle(source).overflow,
        visualOverflow:
          visual === null ? "missing" : getComputedStyle(visual).overflow
      };
    })
  );

  await selector.selectOption(
    "editor-animation.animation.linear-solve.solve-x"
  );
  await scrubber.fill("0.43");
  const linearPairs = await readOverflowPairs();
  expect(linearPairs.length).toBeGreaterThan(0);
  expect(linearPairs.every(
    (pair) =>
      pair.sourceOverflow === pair.visualOverflow &&
      pair.visualOverflow === "visible"
  )).toBe(true);

  await selector.selectOption(
    "editor-animation.sample.animation.radical-rewrite.square-root-as-power"
  );
  await scrubber.fill("0.65");
  const radicalPairs = await readOverflowPairs();
  expect(radicalPairs.length).toBeGreaterThan(0);
  expect(radicalPairs.every(
    (pair) => pair.sourceOverflow === pair.visualOverflow
  )).toBe(true);
  expect(radicalPairs.some(
    (pair) =>
      pair.ownerId.includes("root-notation") &&
      pair.visualOverflow === "hidden"
  )).toBe(true);
});

test("fraction simplification renders factor, common-factor, and simplified states", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.fraction-simplification.basic"
  );

  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-id",
    "animation.generated.fraction-expression.two-fourths"
  );

  let transition = player.locator("[data-kp-editor-equation-transition-id]");
  await scrubber.fill("0.08");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-fraction-choreography",
    "split-factors"
  );
  await expect(transition.locator(
    '[data-kp-editor-equation-source] [data-kp-editor-fraction-focus-role="split-factors"]'
  )).toHaveCount(2);

  await scrubber.fill("0.18");
  const splitDescendants = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-equation-lineage-edge-id$="-splits"]'
  );
  await expect(splitDescendants).toHaveCount(4);
  expect(new Set(await splitDescendants.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("data-kp-equation-motion-path-variant"))
  ))).toEqual(new Set(["arc-above", "arc-below"]));
  const splitTransforms = await splitDescendants.evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).transform)
  );
  expect(new Set(splitTransforms).size).toBe(2);

  await scrubber.fill("0.5");
  transition = player.locator("[data-kp-editor-equation-transition-id]");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-fraction-choreography",
    "separate-common-factor"
  );
  const sourceBar = transition.locator(
    "[data-kp-editor-equation-source] .frac-line[data-kp-motion-id]"
  );
  const targetBars = transition.locator(
    "[data-kp-editor-equation-target] .frac-line[data-kp-motion-id]"
  );
  await expect(sourceBar).toHaveCount(1);
  await expect(targetBars).toHaveCount(2);
  expect(await sourceBar.evaluate((element) => (element as HTMLElement).style.transform))
    .toContain("scaleX(");
  await expect(targetBars.nth(0)).toHaveCSS("opacity", "0");
  expect(Number(await targetBars.nth(1).evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeGreaterThan(0);
  const mergingProductSigns = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-equation-lineage-edge-id="product-signs-merge"]'
  );
  await expect(mergingProductSigns).toHaveCount(2);
  expect(await mergingProductSigns.nth(0).evaluate(
    (element) => getComputedStyle(element).transform
  )).not.toBe(await mergingProductSigns.nth(1).evaluate(
    (element) => getComputedStyle(element).transform
  ));

  await expect(player.locator("[data-kp-editor-equation-transition-id]"))
    .toHaveAttribute(
      "data-kp-editor-equation-transition-id",
      "transform.generated.fraction-expression.two-fourths.merge-common-factor"
    );
  await expect(player.locator("[data-kp-editor-equation-source] [data-kp-editor-equation-object-id]"))
    .toHaveAttribute(
      "data-kp-editor-equation-object-id",
      "expression.generated.fraction-expression.two-fourths.factored"
    );
  await expect(player.locator("[data-kp-editor-equation-target] [data-kp-editor-equation-object-id]"))
    .toHaveAttribute(
      "data-kp-editor-equation-object-id",
      "expression.generated.fraction-expression.two-fourths.common-factor"
    );
  await expect(player.locator("[data-kp-editor-equation-transition-id]"))
    .toHaveAttribute("data-kp-editor-equation-semantic-motion", "active");
  await expect(player.locator("[data-kp-editor-equation-transition-id]"))
    .toHaveAttribute("data-kp-editor-equation-semantic-progress", "0.5");
  await expect(player.locator("[data-kp-editor-equation-source] [data-kp-motion-id]"))
    .toHaveCount(7);
  await expect(player.locator("[data-kp-editor-equation-target] .frac-line[data-kp-motion-id]"))
    .toHaveCount(2);

  await scrubber.fill("0.75");
  transition = player.locator("[data-kp-editor-equation-transition-id]");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-fraction-choreography",
    "simplify-unit-factor"
  );
  const cancelBundle = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-editor-fraction-focus-role="simplify-unit-factor"]'
  );
  await expect(cancelBundle).toHaveCount(4);
  await scrubber.fill("0.86");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-annihilation-phase",
    "compress"
  );
  const multiplicativeWitness = transition.locator(
    "[data-kp-editor-annihilation-witness]"
  );
  await expect(multiplicativeWitness).toContainText("1");
  await expect(multiplicativeWitness.locator(".katex")).toHaveCount(1);
  expect(Number(await multiplicativeWitness.evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeGreaterThan(0);
  await scrubber.fill("0.94");
  const cancelOpacities = await cancelBundle.evaluateAll((elements) =>
    elements.map((element) => Number(getComputedStyle(element).opacity))
  );
  expect(cancelOpacities.every((opacity) => opacity > 0 && opacity < 1)).toBe(true);
  await expect(transition).toHaveAttribute(
    "data-kp-editor-annihilation-compaction",
    "0"
  );

  await scrubber.fill("1");
  await expect(player.locator("[data-kp-editor-equation-transition-id]"))
    .toHaveAttribute("data-kp-editor-equation-motif", "fraction-unit-absorb");
  await expect(player.locator("[data-kp-editor-equation-target] [data-kp-editor-equation-object-id]"))
    .toHaveAttribute(
      "data-kp-editor-equation-object-id",
      "expression.generated.fraction-expression.two-fourths.simplified"
    );
  await expect(player.locator("[data-kp-editor-equation-target]"))
    .toHaveCSS("opacity", "1");
});

test("exponent and radical family animations render their semantic rewrite motifs", async ({
  page
}) => {
  await page.goto(editorUrl);

  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.exponent-combine.square-as-product"
  );
  let player = page.locator("[data-kp-editor-animation-player]");
  let scrubber = player.locator('[data-action="seek-editor-animation"]');
  let transition = player.locator("[data-kp-editor-equation-transition-id]");
  await scrubber.fill("0.08");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-exponent-law-choreography",
    "peel-one-factor"
  );
  await expect(transition.locator(
    '[data-kp-editor-equation-source] [data-kp-editor-exponent-law-focus-role="peel-one-factor"]'
  )).toHaveCount(2);

  await scrubber.fill("0.2");
  const emissions = transition.locator(
    "[data-kp-editor-equation-target] [data-kp-equation-lineage-edge-id]"
  );
  await expect(emissions).toHaveCount(2);
  expect(new Set(await emissions.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("data-kp-equation-motion-path-variant"))
  ))).toEqual(new Set(["arc-above", "arc-below"]));
  expect(await emissions.nth(0).evaluate((element) => getComputedStyle(element).transform))
    .not.toBe(await emissions.nth(1).evaluate((element) => getComputedStyle(element).transform));

  await scrubber.fill("0.35");
  const sourceExponent = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id$=".initial.exponent"]'
  );
  const residualExponent = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".lowered.residual-exponent"]'
  );
  expect(Number(await sourceExponent.evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeLessThan(0.5);
  expect(Number(await residualExponent.evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeGreaterThan(0.5);

  await scrubber.fill("0.25");
  await expect(transition)
    .toHaveAttribute("data-kp-editor-equation-motif", "exponent-factor-peel");
  await scrubber.fill("0.75");
  transition = player.locator("[data-kp-editor-equation-transition-id]");
  await expect(transition)
    .toHaveAttribute("data-kp-editor-equation-motif", "exponent-unit-absorb");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-exponent-law-choreography",
    "absorb-unit-exponent"
  );
  const unitExponent = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id$=".lowered.residual-exponent"]'
  );
  await expect(unitExponent).toHaveAttribute(
    "data-kp-equation-motion-path-variant",
    "arc-below"
  );
  await scrubber.fill("0.78");
  const unitOpacity = Number(await unitExponent.evaluate(
    (element) => getComputedStyle(element).opacity
  ));
  expect(unitOpacity).toBeGreaterThan(0);
  expect(unitOpacity).toBeLessThan(1);
  await scrubber.fill("0.88");
  expect(Number(await unitExponent.evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeLessThan(0.1);
  await expect(transition.locator("[data-kp-editor-equation-target]"))
    .toContainText("x⋅x");
  await expect(player.locator("[data-kp-editor-equation-target] [data-kp-editor-equation-object-id]"))
    .toHaveAttribute(
      "data-kp-editor-equation-object-id",
      "expression.generated.exponent.square-as-product.expanded"
    );
  await expect(player.locator("[data-kp-editor-equation-transition-id]"))
    .toHaveAttribute("data-kp-editor-equation-semantic-motion", "active");
  const explanationProfile = player.locator(
    "[data-kp-editor-animation-explanation-profile-control]"
  );
  await explanationProfile.selectOption("fluent");
  await scrubber.fill("0.78");
  await expect(player.locator("[data-kp-editor-equation-stage]"))
    .toHaveAttribute(
      "data-kp-editor-equation-explanation-projection",
      "fluent-omit-unit-exponent"
    );
  await expect(unitExponent).toHaveCSS("opacity", "0");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-transition-id",
    "transform.generated.exponent.square-as-product.unwrap-unit-exponent"
  );

  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.radical-rewrite.square-root-as-power"
  );
  player = page.locator("[data-kp-editor-animation-player]");
  scrubber = player.locator('[data-action="seek-editor-animation"]');
  const radicalStage = player.locator("[data-kp-editor-equation-stage]");
  await expect.poll(async () => ({
    ready: await radicalStage.getAttribute(
      "data-kp-editor-radical-morph-ready"
    ),
    fallbackReason: await radicalStage.getAttribute(
      "data-kp-editor-radical-morph-fallback-reason"
    )
  })).toEqual({ ready: "true", fallbackReason: null });
  await scrubber.fill("0.5");
  await expect(player.locator("[data-kp-editor-equation-stage]"))
    .toHaveAttribute(
      "data-kp-editor-equation-material-continuity",
      "radical-rewrite-webgl"
    );
  const radicalMorph = player.locator(
    "[data-kp-editor-radical-webgl-morph]"
  );
  await expect(radicalMorph).toHaveAttribute(
    "data-kp-editor-radical-webgl-target",
    "complete-native-radical-operator"
  );
  await expect(radicalMorph).toHaveAttribute(
    "data-kp-editor-radical-webgl-strategy",
    "signed-distance-field"
  );
  await expect(radicalMorph).toHaveAttribute(
    "data-kp-editor-radical-webgl-primitive",
    "triangle-strip"
  );
  await expect(radicalMorph).toHaveAttribute(
    "data-kp-editor-radical-webgl-target-capture",
    "native-clipped-svg"
  );
  await expect(radicalMorph).toHaveAttribute(
    "data-kp-editor-radical-webgl-growth",
    "simultaneous-radial-from-junction"
  );
  await expect(player.locator("[data-kp-editor-equation-transition-id]"))
    .toHaveAttribute(
      "data-kp-editor-equation-motif",
      "radical-corner-transfer"
    );
  await expect(player.locator("[data-kp-editor-equation-target] [data-kp-editor-equation-object-id]"))
    .toHaveAttribute(
      "data-kp-editor-equation-object-id",
      "expression.generated.radical.square-root-as-power.radical"
    );
  await expect(player.locator("[data-kp-editor-equation-transition-id]"))
    .toHaveAttribute("data-kp-editor-equation-semantic-motion", "active");
  await expect(player.locator("[data-kp-editor-equation-target] [data-kp-radical-native-visual]"))
    .toHaveCount(1);
  await expect(player.locator(
    "[data-kp-editor-equation-target] [data-kp-radical-structural-fragment][data-kp-motion-id]"
  )).toHaveCount(2);
  const completeRadicalGeometry = await player.locator(
    "[data-kp-editor-equation-target]"
  ).evaluate((target) => {
    const native = target.querySelector<HTMLElement>(
      '[data-kp-radical-native-visual="true"]'
    );
    const radicand = target.querySelector<HTMLElement>(
      '[data-kp-motion-id*=".radical.radicand"]'
    );
    if (native === null || radicand === null) {
      throw new Error("Radical endpoint geometry is unavailable.");
    }
    const nativeRect = native.getBoundingClientRect();
    const radicandRect = radicand.getBoundingClientRect();
    return {
      nativeRight: nativeRect.right,
      radicandRight: radicandRect.right
    };
  });
  expect(completeRadicalGeometry.nativeRight)
    .toBeGreaterThanOrEqual(completeRadicalGeometry.radicandRight);
  await scrubber.fill("0.88");
  await expect(player.locator("[data-kp-editor-equation-stage]"))
    .toHaveAttribute(
      "data-kp-editor-equation-native-settlement-phase",
      "native-handoff"
    );
  await scrubber.fill("0.25");
  await expect(radicalMorph).toHaveCSS("opacity", "1");

  const motionPresentation = player.locator(
    "[data-kp-editor-animation-accessibility-control]"
  );
  await motionPresentation.selectOption("reduced-motion");
  await expect(player.locator("[data-kp-editor-equation-stage]"))
    .toHaveAttribute("data-kp-editor-radical-morph-mode", "dom-fallback");
  await expect(player.locator(
    "[data-kp-editor-radical-webgl-morph]"
  )).toHaveCount(0);
  await motionPresentation.selectOption("full-motion");
  await expect(player.locator("[data-kp-editor-equation-stage]"))
    .toHaveAttribute("data-kp-editor-radical-morph-ready", "true");
});

test("radical-succession uses a complete WebGL operator and native settle", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.radical-rewrite.square-root-as-power"
  );

  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");
  const materialLayer = stage.locator(
    "[data-kp-editor-equation-material-layer]"
  );
  const transition = player.locator("[data-kp-editor-equation-transition-id]");
  const sourceBase = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id*=".power.base"]'
  );
  const sourceNotation = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id*=".power.exponent-"]'
  );
  const targetRadical = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*=".radical.radical-hook"]'
  );
  const targetOverbar = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*=".radical.radical-overbar"]'
  );
  const targetNativeRadical = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-radical-native-visual="true"]'
  );
  const targetBase = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*=".radical.radicand"]'
  );
  await stage.evaluate((element) => {
    element.dataset["kpRadicalStageProbe"] = "persistent";
  });

  await scrubber.fill("0.1");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-choreography-phase",
    "orient"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-path-requirement",
    "opposite-corner"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-propagation-rule",
    "far-to-near"
  );
  await expect(
    transition.locator("[data-kp-editor-radical-shared-shadow]")
  ).toHaveCount(1);

  await scrubber.fill("0.25");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-choreography-phase",
    "reflow"
  );
  expect(Number(await transition.getAttribute(
    "data-kp-editor-equation-continuant-reflow-progress"
  ))).toBeGreaterThan(0);
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-source-gather-progress",
    "0"
  );
  expect(await sourceBase.getAttribute("style")).toContain("translate(");
  const baseMaterialOwner = materialLayer.locator(
    '[data-kp-equation-material-owner-id="radical-rewrite.base-radicand"]'
  );
  await expect(baseMaterialOwner).toHaveCSS("opacity", "1");
  await baseMaterialOwner.evaluate((element) => {
    element.dataset["kpRadicalBaseOwnerProbe"] = "same-base";
  });
  await expect(sourceNotation).toHaveCount(3);
  for (const token of await sourceNotation.all()) {
    await expect(token).toHaveCSS("opacity", "1");
    expect(await token.getAttribute("style")).toContain("translate(0px, 0px)");
  }
  await expect(targetRadical).toHaveCSS("opacity", "0");

  await scrubber.fill("0.55");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-choreography-phase",
    "act"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-representational-succession",
    "opposite-corner-seed"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-material-junction-plan-id",
    /^material-junction\./
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-material-junction-sources-ready",
    "false"
  );
  expect(Number(await transition.getAttribute(
    "data-kp-editor-equation-source-gather-progress"
  ))).toBeGreaterThan(0.8);
  for (const token of await sourceNotation.all()) {
    await expect(token).toHaveCSS("opacity", "1");
    await expect(token).toHaveAttribute(
      "data-kp-equation-motion-path-variant",
      "opposite-corner"
    );
    expect(await token.getAttribute("style")).not.toContain("scale(0)");
  }
  await expect(targetRadical).toHaveCSS("opacity", "0");

  await scrubber.fill("0.67");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-material-junction-sources-ready",
    "true"
  );
  await expect(targetRadical).toHaveAttribute(
    "data-kp-equation-motion-path-variant",
    "diagonal-arc-above"
  );
  await expect(targetOverbar).toHaveAttribute(
    "data-kp-equation-motion-path-variant",
    "diagonal-arc-below"
  );
  const targetTransforms = await Promise.all([
    targetRadical.getAttribute("style"),
    targetOverbar.getAttribute("style")
  ]);
  expect(targetTransforms[0]).toContain("translate(");
  expect(targetTransforms[1]).toContain("translate(");
  expect(targetTransforms[0]).not.toBe(targetTransforms[1]);
  const radicalFragments = materialLayer.locator(
    '[data-kp-equation-material-fragment-role^="radical-"]'
  );
  await expect(radicalFragments).toHaveCount(0);
  const radicalMorph = stage.locator(
    "[data-kp-editor-radical-webgl-morph]"
  );
  await expect(radicalMorph).toHaveAttribute(
    "data-kp-editor-radical-webgl-target",
    "complete-native-radical-operator"
  );
  expect(Number(await radicalMorph.evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeGreaterThan(0);
  await expect(
    transition.locator("[data-kp-editor-equation-source]")
  ).toHaveCSS("transform", "none");
  await expect(
    transition.locator("[data-kp-editor-equation-target]")
  ).toHaveCSS("transform", "none");
  await expect(stage).toHaveAttribute(
    "data-kp-radical-stage-probe",
    "persistent"
  );
  await expect(baseMaterialOwner).toHaveAttribute(
    "data-kp-radical-base-owner-probe",
    "same-base"
  );

  await scrubber.fill("0.88");
  const settlementProgress = Number(await stage.getAttribute(
    "data-kp-editor-equation-native-settlement-progress"
  ));
  const targetSettlementState = {
    phase: await stage.getAttribute(
      "data-kp-editor-equation-native-settlement-phase"
    ),
    ready: await stage.getAttribute(
      "data-kp-editor-equation-native-settlement-ready"
    ),
    residual: Number(await stage.getAttribute(
      "data-kp-editor-equation-native-settlement-residual"
    ))
  };
  expect(settlementProgress).toBe(0);
  expect(targetSettlementState.phase).toBe("native-handoff");
  expect(targetSettlementState.ready).toBe("true");
  expect(targetSettlementState.residual).toBe(0);
  const settlingNativeOpacity = Number(
    await targetNativeRadical.evaluate(
      (element) => getComputedStyle(element).opacity
    )
  );
  expect(settlingNativeOpacity).toBe(0);
  await expect(radicalFragments).toHaveCount(0);
  const settlingMorphOpacity = Number(
    await radicalMorph.evaluate(
      (element) => getComputedStyle(element).opacity
    )
  );
  expect(settlingMorphOpacity).toBe(1);
  const targetInkDiagnostic = await stage.evaluate(async (element) => {
    if (!(element instanceof HTMLElement)) {
      throw new Error("Radical stage must be an HTML element.");
    }
    const moduleUrl = "/src/rendering/radical-webgl-morph.ts";
    const module = await import(moduleUrl) as {
      measureKpRadicalWebglInk(
        stage: HTMLElement,
        endpoint: "target"
      ): {
        renderedWebglInkRect: object;
        liveNativeInkRect: object;
        maximumGeometryResidualPx: number;
      } | undefined;
    };
    const comparison = module.measureKpRadicalWebglInk(element, "target");
    if (comparison === undefined) {
      throw new Error("Expected target WebGL and native ink observations.");
    }
    return {
      renderedWebglInkRect: comparison.renderedWebglInkRect,
      liveNativeInkRect: comparison.liveNativeInkRect,
      measuredResidualPx: comparison.maximumGeometryResidualPx,
      recordedResidualPx: Number(
        element.dataset["kpEditorEquationNativeSettlementResidual"]
      )
    };
  });
  expect(targetInkDiagnostic.recordedResidualPx).toBeCloseTo(
    targetInkDiagnostic.measuredResidualPx,
    5
  );
  expect(
    targetInkDiagnostic.measuredResidualPx,
    JSON.stringify(targetInkDiagnostic)
  ).toBeCloseTo(0, 10);

  await scrubber.fill("0.9");
  await expect(baseMaterialOwner).toHaveAttribute(
    "data-kp-radical-base-owner-probe",
    "same-base"
  );
  await scrubber.fill("0.94");
  await expect(stage).toHaveAttribute(
    "data-kp-editor-equation-native-settlement-progress",
    "1"
  );
  await expect(stage).toHaveAttribute(
    "data-kp-editor-equation-native-settlement-phase",
    "native-geometry"
  );
  await expect(materialLayer.locator(
    '[data-kp-equation-material-fragment-role^="radical-"]'
  )).toHaveCount(0);
  await expect(targetNativeRadical).toHaveCSS("opacity", "1");
  await scrubber.fill("1");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-choreography-phase",
    "release"
  );
  await expect(
    transition.locator("[data-kp-editor-radical-shared-shadow]")
  ).toHaveCount(0);
  for (const token of await sourceNotation.all()) {
    await expect(token).toHaveCSS("opacity", "0");
  }
  await expect(targetRadical).toHaveCSS("opacity", "1");
  await expect(targetNativeRadical).toHaveCSS("opacity", "1");
  await expect(targetBase).toHaveCSS("opacity", "1");
  await expect(baseMaterialOwner).toHaveCount(0);
  await expect(materialLayer.locator(
    '[data-kp-equation-material-fragment-role^="radical-"]'
  )).toHaveCount(0);
  expect(await targetRadical.getAttribute("style")).toContain(
    "translate(0px, 0px)"
  );
  expect(await targetRadical.getAttribute("style")).toContain("scale(1)");
  await expect(
    transition.locator("[data-kp-equation-motion-clone-for]")
  ).toHaveCount(0);
});

test("radical material succession is identical under semantic rewind", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.radical-rewrite.square-root-as-power"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");
  const baseOwner = stage.locator(
    '[data-kp-equation-material-owner-id="radical-rewrite.base-radicand"]'
  );
  const morphOwner = stage.locator(
    "[data-kp-editor-radical-webgl-morph]"
  );

  await expect(stage).toHaveAttribute(
    "data-kp-editor-radical-morph-ready",
    "true"
  );
  await scrubber.fill("1");
  const endpointMorphHandle = await morphOwner.elementHandle();
  await morphOwner.evaluate((element) => {
    element.dataset["kpRadicalEndpointRewindProbe"] = "stale-capture";
  });
  await player.getByRole("button", { name: "Rewind" }).click();
  await scrubber.fill("0.02");
  await expect.poll(async () =>
    endpointMorphHandle?.evaluate((element) => element.isConnected)
  ).toBe(false);
  await expect(stage).toHaveAttribute(
    "data-kp-editor-radical-morph-ready",
    "true"
  );
  await expect(stage).toHaveAttribute(
    "data-kp-editor-equation-semantic-progress",
    "0.98"
  );

  await player.getByRole("button", { name: "Reset" }).click();
  await scrubber.fill("0.65");
  await baseOwner.evaluate((element) => {
    element.dataset["kpRadicalRewindProbe"] = "base";
  });
  const midpointMorphHandle = await morphOwner.elementHandle();
  await morphOwner.evaluate((element) => {
    element.dataset["kpRadicalMidpointRewindProbe"] = "stale-capture";
  });
  const observeRewindGeometry = async () => stage.evaluate(
    async (element) => {
      if (!(element instanceof HTMLElement)) {
        throw new Error("Radical stage must be an HTML element.");
      }
      const base = element.querySelector<HTMLElement>(
        '[data-kp-equation-material-owner-id="radical-rewrite.base-radicand"]'
      );
      const moduleUrl = "/src/rendering/radical-webgl-morph.ts";
      const module = await import(moduleUrl) as {
        measureKpRadicalWebglInk(
          stage: HTMLElement,
          endpoint: "target"
        ): {
          renderedWebglInkRect: { left: number; top: number };
        } | undefined;
      };
      const morphInk = module.measureKpRadicalWebglInk(element, "target")
        ?.renderedWebglInkRect;
      if (base === null || morphInk === undefined) {
        throw new Error("Radical rewind geometry is unavailable.");
      }
      const baseRect = base.getBoundingClientRect();
      return [
        { x: baseRect.x, y: baseRect.y },
        { x: morphInk.left, y: morphInk.top }
      ];
    }
  );
  // Compare visible ink rather than the transformed full-stage canvas box.
  // Endpoint calibration may legitimately transform that transparent box.
  const forwardRects = await observeRewindGeometry();

  await player.getByRole("button", { name: "Rewind" }).click();
  await scrubber.fill("0.35");
  await expect(stage).toHaveAttribute(
    "data-kp-editor-equation-semantic-progress",
    "0.65"
  );
  await expect(baseOwner).toHaveAttribute(
    "data-kp-radical-rewind-probe",
    "base"
  );
  await expect(stage).toHaveAttribute(
    "data-kp-editor-radical-morph-ready",
    "true"
  );
  await expect.poll(async () =>
    midpointMorphHandle?.evaluate((element) => element.isConnected)
  ).toBe(false);
  await expect(morphOwner).toHaveAttribute(
    "data-kp-editor-radical-webgl-target",
    "complete-native-radical-operator"
  );
  const rewindRects = await observeRewindGeometry();
  for (const [index, forward] of forwardRects.entries()) {
    const comparison = {
      index,
      forward,
      rewind: rewindRects[index]
    };
    expect(
      Math.abs(rewindRects[index]!.x - forward.x),
      JSON.stringify(comparison)
    ).toBeLessThan(0.75);
    expect(
      Math.abs(rewindRects[index]!.y - forward.y),
      JSON.stringify(comparison)
    ).toBeLessThan(0.75);
  }
  await expect(
    stage.locator(
      '[data-kp-editor-equation-target] [data-kp-motion-id*=".power.exponent-"]'
    )
  ).toHaveCount(3);
});

test("radical rewind interpolates through the composite source-native boundary", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.radical-rewrite.square-root-as-power"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");
  await expect(stage).toHaveAttribute(
    "data-kp-editor-radical-morph-ready",
    "true"
  );
  await scrubber.fill("1");
  await player.getByRole("button", { name: "Rewind" }).click();
  await expect.poll(async () => ({
    ready: await stage.getAttribute("data-kp-editor-radical-morph-ready"),
    reason: await stage.getAttribute(
      "data-kp-editor-radical-morph-fallback-reason"
    )
  })).toEqual({ ready: "true", reason: null });

  const morphStart = kpRadicalConventionalMorphProfile.morph.start;
  const scrubberStep = Number(await scrubber.getAttribute("step"));
  const sourceBoundarySamples = [
    morphStart,
    morphStart * 0.5,
    morphStart * 0.1,
    scrubberStep,
    0
  ];
  const samples: Array<{
    semanticProgress: number;
    nativeOpacity: number;
    morphOpacity: number;
    recordedNativeOpacity: number;
    sourceGeometryReady: boolean;
    sourceGeometryResidualPx: number;
  }> = [];
  for (const semanticProgress of sourceBoundarySamples) {
    await scrubber.fill(String(Number((1 - semanticProgress).toFixed(3))));
    await expect.poll(async () =>
      Number(
        await stage.getAttribute(
          "data-kp-editor-equation-semantic-progress"
        )
      )
    ).toBeCloseTo(semanticProgress, 5);
    samples.push(await stage.evaluate((element) => {
      const powerBase = element.querySelector<HTMLElement>(
        '[data-kp-motion-id*=".power.base"]'
      );
      const powerLayer = powerBase?.closest<HTMLElement>(
        "[data-kp-editor-equation-source], [data-kp-editor-equation-target]"
      );
      const sourceToken = powerLayer?.querySelector<HTMLElement>(
        '[data-kp-motion-id*=".power.exponent-numerator"]'
      );
      const nativeExponent =
        sourceToken?.closest<HTMLElement>(".msupsub") ??
        sourceToken?.parentElement;
      const morph = element.querySelector<HTMLCanvasElement>(
        "[data-kp-editor-radical-webgl-morph]"
      );
      if (
        nativeExponent === null ||
        nativeExponent === undefined ||
        morph === null
      ) {
        throw new Error(
          "Radical source endpoint requires native and WebGL owners"
        );
      }
      return {
        semanticProgress: Number(
          element.dataset["kpEditorEquationSemanticProgress"]
        ),
        nativeOpacity: Number(getComputedStyle(nativeExponent).opacity),
        morphOpacity: Number(getComputedStyle(morph).opacity),
        recordedNativeOpacity: Number(
          element.dataset["kpEditorEquationSourceSettlementProgress"]
        ),
        sourceGeometryReady:
          element.dataset["kpEditorEquationSourceSettlementReady"] === "true",
        sourceGeometryResidualPx: Number(
          element.dataset["kpEditorEquationSourceSettlementResidual"]
        )
      };
    }));
  }

  for (const sample of samples) {
    if (sample.sourceGeometryReady) {
      expect(sample.sourceGeometryResidualPx).toBeLessThanOrEqual(
        kpRadicalNativeSettlementGeometryTolerancePx
      );
    } else if (sample.semanticProgress < morphStart) {
      expect(sample.sourceGeometryResidualPx).toBeGreaterThan(
        kpRadicalNativeSettlementGeometryTolerancePx
      );
      expect(sample.nativeOpacity).toBe(1);
      expect(sample.morphOpacity).toBe(0);
    }
    expect(sample.nativeOpacity).toBeCloseTo(
      sample.recordedNativeOpacity,
      5
    );
    expect(sample.nativeOpacity + sample.morphOpacity).toBeCloseTo(1, 5);
  }
  for (let index = 1; index < samples.length; index += 1) {
    expect(samples[index]!.nativeOpacity).toBeGreaterThanOrEqual(
      samples[index - 1]!.nativeOpacity
    );
    expect(samples[index]!.morphOpacity).toBeLessThanOrEqual(
      samples[index - 1]!.morphOpacity
    );
  }
  expect(samples.at(-1)).toMatchObject({
    semanticProgress: 0,
    nativeOpacity: 1,
    morphOpacity: 0
  });

  await scrubber.fill("0.96");
  const sourceInkDiagnostic = await stage.evaluate(async (element) => {
    if (!(element instanceof HTMLElement)) {
      throw new Error("Radical stage must be an HTML element.");
    }
    const moduleUrl = "/src/rendering/radical-webgl-morph.ts";
    const module = await import(moduleUrl) as {
      measureKpRadicalWebglSourceInk(stage: HTMLElement): {
        semanticProgress: number;
        renderedWebglInkRect: {
          left: number;
          top: number;
          width: number;
          height: number;
        };
        liveNativeInkRect: {
          left: number;
          top: number;
          width: number;
          height: number;
        };
        positionResidualPx: number;
        sizeResidualPx: number;
        maximumGeometryResidualPx: number;
      } | undefined;
    };
    const comparison = module.measureKpRadicalWebglSourceInk(element);
    if (comparison === undefined) {
      throw new Error("Expected isolated WebGL and live native ink bounds.");
    }
    return {
      ...comparison,
      recordedResidualPx: Number(
        element.dataset["kpEditorEquationSourceSettlementResidual"]
      )
    };
  });
  expect(sourceInkDiagnostic.semanticProgress).toBeCloseTo(0.04, 5);
  expect(sourceInkDiagnostic.renderedWebglInkRect.width).toBeGreaterThan(0);
  expect(sourceInkDiagnostic.renderedWebglInkRect.height).toBeGreaterThan(15);
  expect(sourceInkDiagnostic.liveNativeInkRect.width).toBeGreaterThan(0);
  expect(sourceInkDiagnostic.liveNativeInkRect.height).toBeGreaterThan(15);
  expect(sourceInkDiagnostic.recordedResidualPx).toBeCloseTo(
    sourceInkDiagnostic.maximumGeometryResidualPx,
    5
  );
  expect(sourceInkDiagnostic.sizeResidualPx).toBe(0);
});

test("radical source handoff preserves live fraction ink weight before travel", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.radical-rewrite.square-root-as-power"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");

  await expect(stage).toHaveAttribute(
    "data-kp-editor-radical-morph-ready",
    "true"
  );

  const measureSourceInk = async (semanticProgress: number) => {
    await scrubber.fill(String(semanticProgress));
    await expect.poll(async () =>
      Number(
        await stage.getAttribute(
          "data-kp-editor-equation-semantic-progress"
        )
      )
    ).toBeCloseTo(semanticProgress, 5);
    const observation = await stage.evaluate(async (element) => {
      if (!(element instanceof HTMLElement)) {
        throw new Error("Radical stage must be an HTML element.");
      }
      const moduleUrl = "/src/rendering/radical-webgl-morph.ts";
      const module = await import(moduleUrl) as {
        measureKpRadicalWebglSourceInk(stage: HTMLElement): {
          liveNativeInkRect: {
            left: number;
            top: number;
            width: number;
            height: number;
          };
        } | undefined;
      };
      const comparison = module.measureKpRadicalWebglSourceInk(element);

      if (comparison === undefined) {
        throw new Error("Expected a radical source ink observation.");
      }

      const padding = 2;
      const powerBase = element.querySelector<HTMLElement>(
        '[data-kp-motion-id*=".power.base"]'
      );
      const powerLayer = powerBase?.closest<HTMLElement>(
        "[data-kp-editor-equation-source], [data-kp-editor-equation-target]"
      );
      const nativeExponent = powerLayer?.querySelector<HTMLElement>(
        '[data-kp-motion-id*=".power.exponent-numerator"]'
      )?.closest<HTMLElement>(".msupsub");
      const nativeFraction = powerLayer?.querySelector<HTMLElement>(
        '[data-kp-motion-id*=".power.exponent-numerator"]'
      )?.closest<HTMLElement>(".mfrac");
      const morph = element.querySelector<HTMLCanvasElement>(
        "[data-kp-editor-radical-webgl-morph]"
      );

      if (
        nativeExponent === null ||
        nativeExponent === undefined ||
        nativeFraction === null ||
        nativeFraction === undefined ||
        morph === null
      ) {
        throw new Error("Expected both radical source owners.");
      }

      const fractionRect = nativeFraction.getBoundingClientRect();
      return {
        clip: {
          x: Math.floor(fractionRect.left - padding),
          y: Math.floor(fractionRect.top - padding),
          width: Math.ceil(fractionRect.width + padding * 2),
          height: Math.ceil(fractionRect.height + padding * 2)
        },
        morphOpacity: Number(getComputedStyle(morph).opacity),
        nativeOpacity: Number(getComputedStyle(nativeExponent).opacity)
      };
    });
    const screenshot = await page.screenshot({ clip: observation.clip });

    const ink = await page.evaluate(async (bytes) => {
      const bitmap = await createImageBitmap(
        new Blob([new Uint8Array(bytes)], { type: "image/png" })
      );
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext("2d");

      if (context === null) {
        throw new Error("Could not read the radical source screenshot.");
      }

      context.drawImage(bitmap, 0, 0);
      bitmap.close();
      const pixels = context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height
      ).data;
      let totalDarkness = 0;
      let visibleInkPixels = 0;

      for (let index = 0; index < pixels.length; index += 4) {
        const red = pixels[index] ?? 255;
        const green = pixels[index + 1] ?? 255;
        const blue = pixels[index + 2] ?? 255;
        const darkness = 255 - (red + green + blue) / 3;

        totalDarkness += darkness;
        if (darkness > 16) visibleInkPixels += 1;
      }

      return { totalDarkness, visibleInkPixels };
    }, Array.from(screenshot));

    return { ...ink, ...observation };
  };
  const nativeInk = await measureSourceInk(
    kpRadicalConventionalMorphProfile.morph.start / 2
  );
  const handoffStartInk = await measureSourceInk(
    kpRadicalConventionalMorphProfile.morph.start
  );
  const sourceNotation = stage.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id*=".power.exponent-"]'
  );
  for (const token of await sourceNotation.all()) {
    await expect(token).toHaveAttribute(
      "data-kp-focus-preserves-material-handoff",
      "true"
    );
    await expect(token).toHaveCSS("--kp-focus-outline-strength", "0");
  }
  const webglInk = await measureSourceInk(
    kpRadicalConventionalMorphProfile.morph.start + 0.04
  );
  const darknessRatio = webglInk.totalDarkness / nativeInk.totalDarkness;

  expect(nativeInk.visibleInkPixels).toBeGreaterThan(0);
  expect(webglInk.visibleInkPixels).toBeGreaterThan(0);
  expect(nativeInk).toMatchObject({ morphOpacity: 0, nativeOpacity: 1 });
  expect(handoffStartInk).toMatchObject({
    morphOpacity: 0,
    nativeOpacity: 1
  });
  expect(webglInk).toMatchObject({ morphOpacity: 1, nativeOpacity: 0 });
  expect(
    darknessRatio,
    JSON.stringify({ darknessRatio, nativeInk, webglInk })
  ).toBeGreaterThanOrEqual(0.95);
  expect(
    darknessRatio,
    JSON.stringify({ darknessRatio, nativeInk, webglInk })
  ).toBeLessThanOrEqual(1.05);
});

test("radical handoffs rebuild exactly across direction, fallback, resize, and fonts", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.radical-rewrite.square-root-as-power"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");
  const accessibility = player.locator(
    "[data-kp-editor-animation-accessibility-control]"
  );
  const quality = player.locator(
    "[data-kp-editor-animation-quality-control]"
  );
  const morph = stage.locator("[data-kp-editor-radical-webgl-morph]");

  await quality.selectOption("full");
  await expect(stage).toHaveAttribute(
    "data-kp-editor-radical-morph-ready",
    "true"
  );

  const observeEndpoint = async (endpoint: "source" | "target") =>
    stage.evaluate(async (element, measuredEndpoint) => {
      if (!(element instanceof HTMLElement)) {
        throw new Error("Radical stage must be an HTML element.");
      }
      const moduleUrl = "/src/rendering/radical-webgl-morph.ts";
      const module = await import(moduleUrl) as {
        measureKpRadicalWebglInk(
          stage: HTMLElement,
          endpoint: "source" | "target"
        ): { maximumGeometryResidualPx: number } | undefined;
      };
      const comparison = module.measureKpRadicalWebglInk(
        element,
        measuredEndpoint
      );
      const canvas = element.querySelector<HTMLElement>(
        "[data-kp-editor-radical-webgl-morph]"
      );
      const powerBase = element.querySelector<HTMLElement>(
        '[data-kp-motion-id*=".power.base"]'
      );
      const powerLayer = powerBase?.closest<HTMLElement>(
        "[data-kp-editor-equation-source], [data-kp-editor-equation-target]"
      );
      const native = measuredEndpoint === "source"
        ? powerLayer?.querySelector<HTMLElement>(
            '[data-kp-motion-id*=".power.exponent-numerator"]'
          )?.closest<HTMLElement>(".msupsub")
        : element.querySelector<HTMLElement>(
            '[data-kp-radical-native-visual="true"]'
          );
      if (
        comparison === undefined ||
        canvas === null ||
        native === null ||
        native === undefined
      ) {
        throw new Error(`Missing ${measuredEndpoint} handoff observation.`);
      }
      return {
        semanticProgress: Number(
          element.dataset["kpEditorEquationSemanticProgress"]
        ),
        maximumGeometryResidualPx:
          comparison.maximumGeometryResidualPx,
        movingOpacity: Number(getComputedStyle(canvas).opacity),
        nativeOpacity: Number(getComputedStyle(native).opacity)
      };
    }, endpoint);

  const expectEndpoint = async (
    semanticProgress: number,
    endpoint: "source" | "target"
  ) => {
    await expect.poll(async () =>
      (await observeEndpoint(endpoint)).maximumGeometryResidualPx
    ).toBeLessThanOrEqual(kpRadicalNativeSettlementGeometryTolerancePx);
    await expect.poll(async () =>
      (await observeEndpoint(endpoint)).semanticProgress
    ).toBeCloseTo(semanticProgress, 10);
    await expect.poll(async () => observeEndpoint(endpoint)).toMatchObject({
      movingOpacity: endpoint === "target" ? 1 : 0,
      nativeOpacity: endpoint === "target" ? 0 : 1
    });
  };

  await scrubber.fill("0.04");
  await expectEndpoint(0.04, "source");
  await scrubber.fill("0.88");
  await expectEndpoint(0.88, "target");

  await scrubber.fill("1");
  await player.getByRole("button", { name: "Rewind" }).click();
  await scrubber.fill("0.12");
  await expectEndpoint(0.88, "target");
  await scrubber.fill("0.96");
  await expectEndpoint(0.04, "source");

  await accessibility.selectOption("reduced-motion");
  await expect(stage).toHaveAttribute(
    "data-kp-editor-radical-morph-mode",
    "dom-fallback"
  );
  await expect(morph).toHaveCount(0);
  await accessibility.selectOption("full-motion");
  await expect(stage).toHaveAttribute(
    "data-kp-editor-radical-morph-ready",
    "true"
  );
  await player.getByRole("button", { name: "Reset" }).click();
  await quality.selectOption("efficient");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-quality-tier",
    "efficient"
  );
  await expect(stage).toHaveAttribute(
    "data-kp-editor-radical-morph-mode",
    "dom-fallback"
  );
  await expect(morph).toHaveCount(0);
  await quality.selectOption("full");
  await expect(stage).toHaveAttribute(
    "data-kp-editor-radical-morph-ready",
    "true"
  );

  await player.getByRole("button", { name: "Reset" }).click();
  await scrubber.fill("0.88");
  await expectEndpoint(0.88, "target");
  const preResizeMorph = await morph.elementHandle();
  await page.setViewportSize({ width: 960, height: 800 });
  await expect.poll(async () =>
    preResizeMorph?.evaluate((element) => element.isConnected)
  ).toBe(false);
  await expect(stage).toHaveAttribute(
    "data-kp-editor-radical-morph-ready",
    "true"
  );
  await expectEndpoint(0.88, "target");

  const preFontMorph = await morph.elementHandle();
  await page.evaluate(() => {
    document.fonts.dispatchEvent(new Event("loadingdone"));
  });
  await expect.poll(async () =>
    preFontMorph?.evaluate((element) => element.isConnected)
  ).toBe(false);
  await expect(stage).toHaveAttribute(
    "data-kp-editor-equation-cache-invalidation-reason",
    "fonts"
  );
  await expect(stage).toHaveAttribute(
    "data-kp-editor-radical-morph-ready",
    "true"
  );
  await expectEndpoint(0.88, "target");
});

test("radical bundle and native settlement satisfy continuity budgets", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.radical-rewrite.square-root-as-power"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");
  const transition = stage.locator(
    "[data-kp-editor-equation-transition-id]"
  );

  await scrubber.fill("0.64");
  const continuityDiagnostics = player.locator(
    "[data-kp-editor-animation-gestalt-diagnostics]"
  );
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-continuity-mode",
    "persistent-owners-and-bundle"
  );
  await expect(
    continuityDiagnostics.locator("[data-kp-editor-continuity-bundle]")
  ).toContainText(/fragments →/);
  await expect(
    continuityDiagnostics.locator("[data-kp-editor-continuity-settlement]")
  ).toHaveText("material fragments");
  await expect(
    continuityDiagnostics.locator("[data-kp-editor-continuity-eligibility]")
  ).toContainText("structural exemptions");
  const sourceBase = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id*=".power.base"]'
  );
  const targetRadicand = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*=".radical.radicand"]'
  );
  await expect(sourceBase).toHaveAttribute(
    "data-kp-editor-gestalt-motion-identity",
    "radical-rewrite.base-radicand"
  );
  await expect(targetRadicand).toHaveAttribute(
    "data-kp-editor-gestalt-motion-identity",
    "radical-rewrite.base-radicand"
  );
  for (const selector of [
    '[data-kp-motion-id*=".power.exponent-fraction-line"]',
    '[data-kp-motion-id*=".radical.radical-hook"]',
    '[data-kp-motion-id*=".radical.radical-overbar"]'
  ]) {
    const structuralFragment = transition.locator(selector);
    await expect(structuralFragment).toHaveAttribute(
      "data-kp-editor-gestalt-motion-eligibility",
      "structural-fragment"
    );
    await expect(structuralFragment).toHaveAttribute(
      "data-kp-editor-gestalt-coordinate-space",
      "path-relative"
    );
    expect(await structuralFragment.evaluate((element) => element.style.scale))
      .toBe("1");
  }
  const bundleSamples = await transition.evaluate((element) => {
    const source = element.querySelector<HTMLElement>(
      "[data-kp-editor-equation-source]"
    )!;
    const sourceRect = source.getBoundingClientRect();
    const bundle = (
      element.getAttribute("data-kp-editor-equation-succession-bundle") ?? "0,0"
    ).split(",").map(Number);
    return Array.from(
      source.querySelectorAll<HTMLElement>(
        '[data-kp-motion-id*=".power.exponent-"]'
      )
    ).map((token, index) => {
      const rect = token.getBoundingClientRect();
      return {
        id: `exponent-fragment-${index}`,
        sourceBundlePoint: {
          x: rect.left + rect.width / 2 - sourceRect.left,
          y: rect.top + rect.height / 2 - sourceRect.top
        },
        targetBundlePoint: { x: bundle[0]!, y: bundle[1]! },
        residualTransformPx: 0,
        structuralScaleAlong: 1,
        structuralScaleAcross: 1
      };
    });
  });

  await scrubber.fill("0.84");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-continuity-settlement",
    "native handoff"
  );
  await expect(
    continuityDiagnostics.locator("[data-kp-editor-continuity-settlement]")
  ).toHaveText("native handoff");
  const settlementSamples = await stage.evaluate((element) => {
    const native = element.querySelector<HTMLElement>(
      '[data-kp-radical-native-visual="true"]'
    )!;
    const nativeRect = native.getBoundingClientRect();
    const nativeCenter = {
      x: nativeRect.left + nativeRect.width / 2,
      y: nativeRect.top + nativeRect.height / 2
    };
    return Array.from(
      element.querySelectorAll<HTMLElement>(
        '[data-kp-equation-material-fragment-role^="radical-"]'
      )
    ).map((fragment) => {
      const stageRect = element.getBoundingClientRect();
      const targetLeft = Number(
        fragment.dataset["kpEditorRadicalWebglTargetLeft"]
      );
      const targetTop = Number(
        fragment.dataset["kpEditorRadicalWebglTargetTop"]
      );
      const targetWidth = Number(
        fragment.dataset["kpEditorRadicalWebglTargetWidth"]
      );
      const targetHeight = Number(
        fragment.dataset["kpEditorRadicalWebglTargetHeight"]
      );
      const measuredRect = fragment.getBoundingClientRect();
      const rect = Number.isFinite(targetLeft) &&
        Number.isFinite(targetTop) &&
        Number.isFinite(targetWidth) &&
        Number.isFinite(targetHeight)
        ? {
            left: stageRect.left + targetLeft,
            top: stageRect.top + targetTop,
            width: targetWidth,
            height: targetHeight
          }
        : measuredRect;
      const residualTransformPx = Math.max(
        Math.abs(rect.left - nativeRect.left),
        Math.abs(rect.top - nativeRect.top),
        Math.abs(rect.width - nativeRect.width),
        Math.abs(rect.height - nativeRect.height)
      );
      return {
        id:
          fragment.dataset["kpEquationMaterialFragmentRole"] ??
          "radical-fragment",
        sourceBundlePoint: {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2
        },
        targetBundlePoint: nativeCenter,
        residualTransformPx,
        structuralScaleAlong: 1,
        structuralScaleAcross: 1
      };
    });
  });
  expect(evaluateKpMaterialContinuityQuality({
    reconciliations: [...bundleSamples, ...settlementSamples],
    budgets: {
      ...kpDefaultMaterialContinuityQualityBudgets,
      maximumBundleSeparationPx: 30
    }
  })).toEqual([]);
});

test("function-wrap-family animation visibly wraps and rewinds its argument", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.function-wrap.apply-f"
  );

  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");
  const transition = player.locator("[data-kp-editor-equation-transition-id]");
  const sourceArgument = player.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id$=".input.value"]'
  );
  const targetLeftParen = player.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".wrapped.left-paren"]'
  );
  await stage.evaluate((element) => {
    element.dataset["kpFunctionWrapStageProbe"] = "persistent";
  });

  await scrubber.fill("0.1");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-choreography-phase",
    "orient"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-choreography-plan-id",
    /choreography\..*wrap-function/
  );
  await expect(sourceArgument).toHaveClass(/kp-focus-group/);
  await expect(sourceArgument).toHaveCSS("opacity", "1");

  await scrubber.fill("0.35");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-choreography-phase",
    "reflow"
  );
  await expect(sourceArgument).toHaveCSS("opacity", "1");
  await expect(targetLeftParen).toHaveCSS("opacity", "0");

  await scrubber.fill("0.5");
  await expect(transition)
    .toHaveAttribute("data-kp-editor-equation-motif", "wrap");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-choreography-phase",
    "act"
  );
  await expect(player.locator("[data-kp-editor-equation-source]"))
    .toContainText("x");
  await expect(player.locator("[data-kp-editor-equation-target]"))
    .toContainText("f(x)");
  await expect(player.locator("[data-kp-editor-equation-transition-id]"))
    .toHaveAttribute("data-kp-editor-equation-semantic-motion", "active");
  expect(Number(await player.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*="wrapped.function"]'
  ).evaluate((element) => getComputedStyle(element).opacity))).toBeLessThan(0.05);
  expect(Number(await targetLeftParen.evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeGreaterThan(0);
  await expect(stage).toHaveAttribute(
    "data-kp-function-wrap-stage-probe",
    "persistent"
  );

  await scrubber.fill("0.85");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-choreography-phase",
    "settle"
  );
  await scrubber.fill("1");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-choreography-phase",
    "release"
  );
  await expect(sourceArgument).toHaveCSS("opacity", "0");
  await expect(sourceArgument).toHaveCSS("--kp-focus-z", "0px");
  await expect(sourceArgument).toHaveCSS("--kp-focus-scale", "1");

  await player.getByRole("button", { name: "Rewind animation" }).click();
  await expect(player).toHaveAttribute("data-kp-editor-animation-direction", "rewind");
  await expect(player.locator("[data-kp-editor-equation-source]"))
    .toContainText("f(x)");
  await expect(player.locator("[data-kp-editor-equation-target]"))
    .toContainText("x");
  await player.getByRole("button", { name: "Pause animation" }).click();
});

test("distribution and factoring family animations render opposite semantic directions", async ({
  page
}) => {
  await page.goto(editorUrl);
  const cases = [
    {
      descriptorId: "editor-animation.sample.animation.distribution.expand-a-sum",
      motif: "copy-fan-out",
      reverseChoreography: "fusion",
      sourceId: "expression.generated.distribution.expand-a-sum.factored",
      targetId: "expression.generated.distribution.expand-a-sum.expanded"
    },
    {
      descriptorId: "editor-animation.sample.animation.factoring.factor-common-a",
      motif: "merge-fan-in",
      reverseChoreography: "fission",
      sourceId: "expression.generated.distribution.factor-common-a.expanded",
      targetId: "expression.generated.distribution.factor-common-a.factored"
    }
  ];

  for (const item of cases) {
    await page.locator('[data-action="set-editor-animation"]').selectOption(item.descriptorId);
    const player = page.locator("[data-kp-editor-animation-player]");
    await player.locator('[data-action="seek-editor-animation"]').fill("0.5");
    await expect(player.locator("[data-kp-editor-equation-transition-id]"))
      .toHaveAttribute("data-kp-editor-equation-motif", item.motif);
    await expect(player.locator("[data-kp-editor-equation-source] [data-kp-editor-equation-object-id]"))
      .toHaveAttribute("data-kp-editor-equation-object-id", item.sourceId);
    await expect(player.locator("[data-kp-editor-equation-target] [data-kp-editor-equation-object-id]"))
      .toHaveAttribute("data-kp-editor-equation-object-id", item.targetId);
    await expect(player.locator("[data-kp-editor-equation-transition-id]"))
      .toHaveAttribute("data-kp-editor-equation-semantic-motion", "active");
    await player.getByRole("button", { name: "Rewind animation" }).click();
    await player.locator('[data-action="seek-editor-animation"]').fill("0.5");
    await expect(player.locator("[data-kp-editor-equation-transition-id]"))
      .toHaveAttribute(
        "data-kp-editor-equation-reverse-choreography",
        item.reverseChoreography
      );
    await expect(player.locator("[data-kp-editor-equation-transition-id]"))
      .toHaveAttribute(
        "data-kp-editor-equation-reverse-validity",
        "mathematical-inverse"
      );
  }
});

test("wrap and distribution satisfy their executable choreography contracts", async ({
  page
}) => {
  await page.goto(editorUrl);
  const picker = page.locator('[data-action="set-editor-animation"]');

  const wrapBaseline = equationAnimationConformanceBaseline(
    "animation.generated.function-wrap.apply-f"
  );
  const wrapFixture = kpEquationVisualMotifConformanceFixture(wrapBaseline.animationId);
  expect(wrapFixture.requiredTrustedMotifIds).toContain("wrap");
  expect(wrapFixture.rewindPhaseIds).toEqual([...wrapFixture.semanticPhaseIds].reverse());
  await picker.selectOption(wrapBaseline.descriptorId);
  let player = page.locator("[data-kp-editor-animation-player]");
  let scrubber = player.locator('[data-action="seek-editor-animation"]');
  const wrapTransition = player.locator("[data-kp-editor-equation-transition-id]");
  const wrapSourceValue = player.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id$=".input.value"]'
  );
  const wrapTargetArgument = player.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".wrapped.argument"]'
  );
  const wrapTargetFunction = player.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".wrapped.function"]'
  );
  const wrapTargetLeftParen = player.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".wrapped.left-paren"]'
  );

  expect(wrapBaseline.gaps).toEqual([]);
  await expect(wrapTransition).toHaveAttribute(
    "data-kp-editor-equation-enclosure-choreography",
    "wrap"
  );

  await scrubber.fill("0");
  await expect(wrapSourceValue).toHaveCSS("opacity", "1");
  await expect(wrapTargetArgument).toHaveCSS("opacity", "0");
  await scrubber.fill("0.5");
  await expect(wrapSourceValue).toHaveCSS("opacity", "1");
  await expect(wrapTargetArgument).toHaveCSS("opacity", "0");
  await expect(wrapTransition).toHaveAttribute(
    "data-kp-editor-equation-persistent-travel-progress",
    "1"
  );
  expect(Number(await wrapTargetLeftParen.evaluate((element) => getComputedStyle(element).opacity)))
    .toBeGreaterThan(0);
  expect(Number(await wrapTargetFunction.evaluate((element) => getComputedStyle(element).opacity)))
    .toBeLessThan(0.05);
  await scrubber.fill("0.99");
  await expect(wrapSourceValue).toHaveCSS("opacity", "1");
  await expect(wrapTargetArgument).toHaveCSS("opacity", "0");
  await scrubber.fill("1");
  await expect(wrapSourceValue).toHaveCSS("opacity", "0");
  await expect(wrapTargetArgument).toHaveCSS("opacity", "1");
  await player.getByRole("button", { name: "Rewind animation" }).click();
  await scrubber.fill("0.5");
  await expect(player.locator('[data-kp-editor-equation-source] [data-kp-motion-id$=".wrapped.argument"]'))
    .toHaveCSS("opacity", "0");
  await expect(player.locator('[data-kp-editor-equation-target] [data-kp-motion-id$=".input.value"]'))
    .toHaveCSS("opacity", "1");

  const distributionBaseline = equationAnimationConformanceBaseline(
    "animation.generated.distribution.expand-a-sum"
  );
  const distributionFixture = kpEquationVisualMotifConformanceFixture(
    distributionBaseline.animationId
  );
  expect(distributionFixture.requiredTrustedMotifIds).toContain("fan-out");
  expect(distributionFixture.accessibility.find((variant) => variant.mode === "reduced-motion")?.preservesPhaseIds)
    .toEqual(distributionFixture.semanticPhaseIds);
  await picker.selectOption(distributionBaseline.descriptorId);
  player = page.locator("[data-kp-editor-animation-player]");
  scrubber = player.locator('[data-action="seek-editor-animation"]');
  await scrubber.fill("0.5");
  const transition = player.locator("[data-kp-editor-equation-transition-id]");
  const sourceFactor = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id$=".factored.factor"]'
  );
  const targetFactors = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$="-factor"]'
  );
  const sourceLeftTerm = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id$=".factored.left-term"]'
  );
  const targetLeftTerm = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".expanded.left-term"]'
  );
  const sourceRightTerm = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id$=".factored.right-term"]'
  );
  const targetRightTerm = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".expanded.right-term"]'
  );
  const sourcePlus = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id$=".factored.plus"]'
  );
  const targetPlus = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".expanded.plus"]'
  );

  await scrubber.fill("0.18");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-distribution-choreography",
    /distribution-choreography$/
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-distribution-phase",
    "reflow-addends"
  );
  const previewReflow = Number(await transition.getAttribute(
    "data-kp-editor-equation-distribution-addend-reflow"
  ));
  expect(previewReflow).toBeGreaterThan(0);
  expect(previewReflow).toBeLessThan(0.2);
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-distribution-grouping-opacity",
    "1"
  );
  expect(parseFloat(await sourceFactor.evaluate(
    (element) => (element as HTMLElement).style.getPropertyValue(
      "--kp-focus-outline-strength"
    )
  ))).toBeGreaterThan(0);
  await expect(targetFactors.nth(0)).toHaveCSS("opacity", "0");
  await expect(targetFactors.nth(1)).toHaveCSS("opacity", "0");

  await scrubber.fill("0.5");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-motif",
    distributionBaseline.observedMotif
  );
  expect(distributionBaseline.gaps).toEqual([]);
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-lineage-choreography",
    "copy-fan-out"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-lineage-path-count",
    "2"
  );
  await expect(sourceFactor).toHaveCSS("opacity", "1");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-distribution-owner-side",
    "targets"
  );
  await expect(targetFactors).toHaveCount(2);
  await expect(targetFactors.nth(0)).toHaveCSS("opacity", "0");
  expect(Number(await targetFactors.nth(1).evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeGreaterThan(0);
  await expect(targetFactors.nth(0)).toHaveAttribute(
    "data-kp-editor-distribution-semantic-index",
    "0"
  );
  await expect(targetFactors.nth(1)).toHaveAttribute(
    "data-kp-editor-distribution-semantic-index",
    "1"
  );
  const pathIds = await targetFactors.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("data-kp-equation-lineage-path-id"))
  );
  expect(pathIds.every((pathId) => pathId !== null)).toBe(true);
  expect(new Set(pathIds).size).toBe(2);
  const pathVariants = await targetFactors.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("data-kp-equation-motion-path-variant"))
  );
  expect(new Set(pathVariants)).toEqual(new Set(["arc-above"]));
  expect(await targetFactors.nth(0).evaluate((element) => getComputedStyle(element).transform))
    .not.toBe(await targetFactors.nth(1).evaluate((element) => getComputedStyle(element).transform));
  const transitProgress = Number(await transition.getAttribute(
    "data-kp-editor-equation-lineage-transit-progress"
  ));
  expect(transitProgress).toBeGreaterThan(0);
  expect(transitProgress).toBeLessThan(1);

  await scrubber.fill("0.68");
  const groupingOpacity = Number(await transition.getAttribute(
    "data-kp-editor-equation-distribution-grouping-opacity"
  ));
  expect(groupingOpacity).toBeGreaterThan(0);
  expect(groupingOpacity).toBeLessThan(1);

  await scrubber.fill("0.83");
  const settlementOwnerState = await Promise.all([
    sourceFactor,
    sourceLeftTerm,
    targetFactors.nth(0),
    targetLeftTerm,
    sourcePlus,
    targetPlus,
    sourceRightTerm,
    targetRightTerm
  ].map((locator) => locator.evaluate((element) => ({
    opacity: Number(getComputedStyle(element).opacity)
  }))));
  expect(settlementOwnerState[1]!.opacity).toBe(1);
  expect(settlementOwnerState[3]!.opacity).toBe(0);
  expect(settlementOwnerState[4]!.opacity).toBe(1);
  expect(settlementOwnerState[5]!.opacity).toBe(0);
  expect(settlementOwnerState[6]!.opacity).toBe(1);
  expect(settlementOwnerState[7]!.opacity).toBe(0);
  await scrubber.fill("0.939");
  const movingTermBeforeHandoff = await sourceLeftTerm.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const rect = range.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width,
      height: rect.height
    };
  });
  const movingOperatorBeforeHandoff = await sourcePlus.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const rect = range.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width,
      height: rect.height
    };
  });
  await expect(sourceLeftTerm).toHaveCSS("opacity", "1");
  await expect(targetLeftTerm).toHaveCSS("opacity", "0");
  await expect(sourceRightTerm).toHaveCSS("opacity", "1");
  await expect(targetRightTerm).toHaveCSS("opacity", "0");
  await expect(sourcePlus).toHaveCSS("opacity", "1");
  await expect(targetPlus).toHaveCSS("opacity", "0");
  await scrubber.fill("0.94");
  await expect(sourceFactor).toHaveCSS("opacity", "0");
  await expect(sourceLeftTerm).toHaveCSS("opacity", "0");
  await expect(targetFactors.nth(0)).toHaveCSS("opacity", "1");
  await expect(targetLeftTerm).toHaveCSS("opacity", "1");
  await expect(sourceRightTerm).toHaveCSS("opacity", "0");
  await expect(targetRightTerm).toHaveCSS("opacity", "1");
  await expect(sourcePlus).toHaveCSS("opacity", "0");
  await expect(targetPlus).toHaveCSS("opacity", "1");
  const termBeforeEndpoint = await targetLeftTerm.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const rect = range.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width,
      height: rect.height
    };
  });
  expect(Math.hypot(
    termBeforeEndpoint.x - movingTermBeforeHandoff.x,
    termBeforeEndpoint.y - movingTermBeforeHandoff.y
  )).toBeLessThan(0.05);
  expect(Math.abs(
    termBeforeEndpoint.width - movingTermBeforeHandoff.width
  )).toBeLessThan(0.05);
  expect(Math.abs(
    termBeforeEndpoint.height - movingTermBeforeHandoff.height
  )).toBeLessThan(0.05);
  const plusBeforeEndpoint = await targetPlus.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const rect = range.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width,
      height: rect.height
    };
  });
  expect(Math.hypot(
    plusBeforeEndpoint.x - movingOperatorBeforeHandoff.x,
    plusBeforeEndpoint.y - movingOperatorBeforeHandoff.y
  )).toBeLessThan(0.05);
  expect(Math.abs(
    plusBeforeEndpoint.width - movingOperatorBeforeHandoff.width
  )).toBeLessThan(0.05);
  expect(Math.abs(
    plusBeforeEndpoint.height - movingOperatorBeforeHandoff.height
  )).toBeLessThan(0.05);

  await scrubber.fill("0.359");
  const beforeFormerTransfer = await sourceFactor.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      opacity: Number(getComputedStyle(element).opacity)
    };
  });
  await scrubber.fill("0.36");
  const afterFormerTransfer = await sourceFactor.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      opacity: Number(getComputedStyle(element).opacity)
    };
  });
  expect(Math.hypot(
    afterFormerTransfer.x - beforeFormerTransfer.x,
    afterFormerTransfer.y - beforeFormerTransfer.y
  )).toBeLessThan(1);
  expect(Math.abs(
    afterFormerTransfer.opacity - beforeFormerTransfer.opacity
  )).toBeLessThan(0.01);
  await scrubber.fill("1");
  await expect(sourceFactor).toHaveCSS("opacity", "0");
  const plusAtEndpoint = await targetPlus.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const rect = range.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  expect(Math.hypot(
    plusAtEndpoint.x - plusBeforeEndpoint.x,
    plusAtEndpoint.y - plusBeforeEndpoint.y
  )).toBeLessThan(0.05);
  await expect(targetFactors.nth(0)).toHaveCSS("opacity", "1");
  await expect(targetFactors.nth(1)).toHaveCSS("opacity", "1");
  await expect(sourceFactor).toHaveCSS("--kp-focus-z", "0px");
  await expect(sourceFactor).toHaveCSS("--kp-focus-scale", "1");
  await expect(sourceFactor).toHaveCSS("--kp-focus-outline-strength", "0");
  await player.getByRole("button", { name: "Rewind animation" }).click();
  await scrubber.fill("0.5");
  await expect(player).toHaveAttribute("data-kp-editor-animation-direction", "rewind");
  await expect(player.locator('[data-kp-editor-equation-target] [data-kp-motion-id$=".factored.factor"]'))
    .toHaveCSS("opacity", "1");
});

test("factoring coalesces repeated factors through its inverse choreography", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.factoring.factor-common-a"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const transition = player.locator("[data-kp-editor-equation-transition-id]");
  const sourceFactors = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id$="-factor"]'
  );
  const commonFactor = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".factored.factor"]'
  );
  const sourceOperator = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id$=".expanded.plus"]'
  );
  const targetOperator = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".factored.plus"]'
  );

  await scrubber.fill("0.18");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-factoring-choreography",
    /factoring-choreography$/
  );
  await expect(sourceFactors).toHaveCount(2);
  await expect(sourceFactors.nth(0)).toHaveCSS("opacity", "1");
  await expect(sourceFactors.nth(1)).toHaveCSS("opacity", "1");
  await expect(commonFactor).toHaveCSS("opacity", "0");
  const previewCompaction = Number(await transition.getAttribute(
    "data-kp-editor-equation-factoring-addend-compaction"
  ));
  expect(previewCompaction).toBeGreaterThan(0);
  expect(previewCompaction).toBeLessThan(0.2);
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-factoring-grouping-opacity",
    "0"
  );
  expect(parseFloat(await sourceFactors.nth(0).evaluate(
    (element) => (element as HTMLElement).style.getPropertyValue(
      "--kp-focus-outline-strength"
    )
  ))).toBeGreaterThan(0);

  await scrubber.fill("0.5");
  await expect(sourceFactors.nth(0)).toHaveAttribute(
    "data-kp-editor-factoring-semantic-index",
    "0"
  );
  await expect(sourceFactors.nth(1)).toHaveAttribute(
    "data-kp-editor-factoring-semantic-index",
    "1"
  );
  await expect(sourceFactors.nth(0)).toHaveCSS("opacity", "1");
  await expect(sourceFactors.nth(1)).toHaveCSS("opacity", "1");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-factoring-owner-side",
    "sources"
  );
  expect(await sourceFactors.nth(0).evaluate((element) => getComputedStyle(element).transform))
    .not.toBe(await sourceFactors.nth(1).evaluate((element) => getComputedStyle(element).transform));
  const pathVariants = await sourceFactors.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("data-kp-equation-motion-path-variant"))
  );
  expect(new Set(pathVariants)).toEqual(new Set(["arc-above", "arc-below"]));

  await scrubber.fill("0.68");
  const groupingOpacity = Number(await transition.getAttribute(
    "data-kp-editor-equation-factoring-grouping-opacity"
  ));
  expect(groupingOpacity).toBeGreaterThan(0);
  expect(groupingOpacity).toBeLessThan(1);
  await expect(sourceFactors.nth(0)).toHaveCSS("opacity", "0");
  await expect(sourceFactors.nth(1)).toHaveCSS("opacity", "0");
  await expect(commonFactor).toHaveCSS("opacity", "1");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-factoring-owner-side",
    "targets"
  );

  await scrubber.fill("0.9");
  await expect(commonFactor).toHaveCSS("opacity", "1");
  await expect(sourceFactors.nth(1)).toHaveCSS("opacity", "0");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-factoring-grouping-opacity",
    "1"
  );
  await expect(sourceFactors.nth(0)).toHaveCSS("--kp-focus-outline-strength", "0");

  await scrubber.fill("0.599");
  await expect(sourceFactors.nth(0)).toHaveCSS("opacity", "1");
  await expect(sourceFactors.nth(1)).toHaveCSS("opacity", "1");
  await expect(commonFactor).toHaveCSS("opacity", "0");
  await scrubber.fill("0.6");
  const fusionCenters = await sourceFactors.evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })
  );
  const commonFactorCenter = await commonFactor.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  expect(fusionCenters.every((center) =>
    Math.abs(center.x - commonFactorCenter.x) < 1 &&
    Math.abs(center.y - commonFactorCenter.y) < 1
  )).toBe(true);
  await expect(sourceFactors.nth(0)).toHaveCSS("opacity", "0");
  await expect(sourceFactors.nth(1)).toHaveCSS("opacity", "0");
  await expect(commonFactor).toHaveCSS("opacity", "1");
  await scrubber.fill("0.94");
  await expect(sourceOperator).toHaveCSS("opacity", "1");
  await expect(targetOperator).toHaveCSS("opacity", "0");
  const movingOperatorBeforeFactoringHandoff = await sourceOperator.evaluate(
    (element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const rect = range.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        width: rect.width,
        height: rect.height
      };
    }
  );
  await scrubber.fill("1");
  await expect(sourceFactors.nth(0)).toHaveCSS("opacity", "0");
  await expect(sourceFactors.nth(1)).toHaveCSS("opacity", "0");
  await expect(commonFactor).toHaveCSS("opacity", "1");
  await expect(sourceOperator).toHaveCSS("opacity", "0");
  await expect(targetOperator).toHaveCSS("opacity", "1");
  const operatorAfterFactoringHandoff = await targetOperator.evaluate(
    (element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const rect = range.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        width: rect.width,
        height: rect.height
      };
    }
  );
  expect(Math.hypot(
    movingOperatorBeforeFactoringHandoff.x - operatorAfterFactoringHandoff.x,
    movingOperatorBeforeFactoringHandoff.y - operatorAfterFactoringHandoff.y
  )).toBeLessThan(0.05);
  expect(Math.abs(
    movingOperatorBeforeFactoringHandoff.width -
      operatorAfterFactoringHandoff.width
  )).toBeLessThan(0.05);
  expect(Math.abs(
    movingOperatorBeforeFactoringHandoff.height -
      operatorAfterFactoringHandoff.height
  )).toBeLessThan(0.05);
  await player.getByRole("button", { name: "Rewind animation" }).click();
  await scrubber.fill("0.5");
  await expect(player).toHaveAttribute("data-kp-editor-animation-direction", "rewind");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-factoring-choreography",
    /factoring-choreography$/
  );
});

test("inequality family animation visibly flips its relation", async ({ page }) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.inequality.sign-flip.basic"
  );

  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  await scrubber.fill("0.4");
  const transition = player.locator("[data-kp-editor-equation-transition-id]");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-motif",
    "relation-flip"
  );
  await expect(transition.locator("[data-kp-editor-equation-motif-label]"))
    .toHaveText("relation flip");
  await expect(transition.locator("[data-kp-editor-equation-source]"))
    .toContainText("x<3");
  await expect(transition.locator("[data-kp-editor-equation-target]"))
    .toContainText("−2x>−6");
  await expect(transition)
    .toHaveAttribute("data-kp-editor-equation-semantic-motion", "active");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-inequality-pivot-choreography",
    "negative-scale-relation-pivot"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-inequality-relation-pivot",
    "0"
  );
  const sourceRelation = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id*="source.relation"]'
  );
  const targetMultiplier = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*="target.lhs.multiplier"]'
  );
  await expect(
    targetMultiplier
  ).not.toHaveCSS("opacity", "0");

  await scrubber.fill("0.65");
  await expect(sourceRelation).toHaveCSS("opacity", "1");
  expect(await sourceRelation.getAttribute("style")).toContain("rotate(");
  expect(await sourceRelation.getAttribute("style")).not.toContain("rotate(0deg)");

  await scrubber.fill("1");
  await expect(sourceRelation).toHaveCSS("opacity", "0");
  await expect(
    transition.locator('[data-kp-editor-equation-target] [data-kp-motion-id*="target.relation"]')
  ).toHaveCSS("opacity", "1");
});

test("calculus equation families render derivative and FTC forms", async ({ page }) => {
  await page.goto(editorUrl);

  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.derivative-rules.basic"
  );
  let player = page.locator("[data-kp-editor-animation-player]");
  await player.locator('[data-action="seek-editor-animation"]').fill("0.5");
  await expect(player.locator("[data-kp-editor-equation-source] [data-kp-editor-equation-object-id]"))
    .toHaveAttribute(
      "data-kp-editor-equation-object-id",
      "expression.generated.calculus.derivative.power-rule-x-cubed.initial"
    );
  await expect(player.locator("[data-kp-editor-equation-target] [data-kp-editor-equation-object-id]"))
    .toHaveAttribute(
      "data-kp-editor-equation-object-id",
      "expression.generated.calculus.derivative.power-rule-x-cubed.derived"
    );

  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.integral-ftc.basic"
  );
  player = page.locator("[data-kp-editor-animation-player]");
  await player.locator('[data-action="seek-editor-animation"]').fill("1");
  await expect(player.locator("[data-kp-editor-equation-target] [data-kp-editor-equation-object-id]"))
    .toHaveCount(2);
  await expect(player.locator('[data-kp-editor-equation-target] [data-kp-editor-equation-object-id="formula-ftc-derivative"]'))
    .toBeVisible();
  await expect(player.locator('[data-kp-editor-equation-target] [data-kp-editor-equation-object-id="formula-ftc-net-change"]'))
    .toBeVisible();
});

test("derivative power rule preserves exponent lineage through semantic arcs", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.animation.generated.calculus.derivative.power-rule-x-cubed"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const transition = player.locator(
    "[data-kp-editor-equation-transition-id]"
  );
  const sourceExponent = transition.locator(
    '[data-kp-editor-derivative-power-role="source-exponent"]'
  );
  const coefficient = transition.locator(
    '[data-kp-editor-derivative-power-role="coefficient-descendant"]'
  );
  const successor = transition.locator(
    '[data-kp-editor-derivative-power-role="successor-descendant"]'
  );

  await scrubber.fill("0.16");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-semantic-motion",
    "active"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-motif",
    "derivative-power"
  );
  await expect(sourceExponent).toHaveCSS("opacity", "1");
  await expect(coefficient).toHaveCSS("opacity", "0");
  await expect(successor).toHaveCSS("opacity", "0");

  await scrubber.fill("0.56");
  await expect(sourceExponent).toHaveCSS("opacity", "1");
  await expect(coefficient).toHaveCSS("opacity", "1");
  await expect(successor).toHaveCSS("opacity", "1");
  await expect(coefficient).toHaveAttribute(
    "data-kp-equation-motion-path-variant",
    "arc-below"
  );
  await expect(successor).toHaveAttribute(
    "data-kp-equation-motion-path-variant",
    "arc-above"
  );
  const mid = await transition.evaluate((element) => {
    const sourceBase = element.querySelector<HTMLElement>(
      '[data-kp-editor-equation-source] [data-kp-motion-id$=".base"]'
    )!;
    const targetBase = element.querySelector<HTMLElement>(
      '[data-kp-editor-equation-target] [data-kp-motion-id$=".base"]'
    )!;
    const sourceRect = sourceBase.getBoundingClientRect();
    const targetRect = targetBase.getBoundingClientRect();
    return {
      baseCenterDelta: Math.hypot(
        sourceRect.left + sourceRect.width / 2 -
          (targetRect.left + targetRect.width / 2),
        sourceRect.top + sourceRect.height / 2 -
          (targetRect.top + targetRect.height / 2)
      ),
      sourceScale: new DOMMatrix(
        getComputedStyle(element.querySelector<HTMLElement>(
          '[data-kp-editor-derivative-power-role="source-exponent"]'
        )!).transform
      ).a
    };
  });
  expect(mid.baseCenterDelta).toBeLessThan(1);
  expect(mid.sourceScale).toBeGreaterThanOrEqual(0.7);
  expect(mid.sourceScale).toBeLessThan(1);

  await scrubber.fill("0.82");
  const settlingOpacity = Number(await sourceExponent.evaluate(
    (element) => getComputedStyle(element).opacity
  ));
  expect(settlingOpacity).toBeGreaterThan(0);
  expect(settlingOpacity).toBeLessThan(1);

  await scrubber.fill("1");
  await expect(sourceExponent).toHaveCSS("opacity", "0");
  await expect(coefficient).toHaveCSS("opacity", "1");
  await expect(successor).toHaveCSS("opacity", "1");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-derivative-power-phase",
    "complete"
  );
});

test("derivative sum rule fans one operator across persistent addends before resolving", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.animation.generated.calculus.derivative.sum-rule-polynomial"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const transition = player.locator("[data-kp-editor-equation-transition-id]");

  await scrubber.fill("0.25");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-transition-id",
    /distribute-sum-rule/
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-semantic-motion",
    "active"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-motif",
    "copy-fan-out"
  );
  const sourceTerms = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id*=".initial.term."]'
  );
  await expect(sourceTerms).toHaveCount(2);
  await expect(sourceTerms.nth(0)).toHaveCSS("opacity", "1");
  await expect(sourceTerms.nth(1)).toHaveCSS("opacity", "1");
  const localOperators = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*=".distributed.operator."]'
  );
  await expect(localOperators).toHaveCount(2);
  await expect(localOperators.nth(0)).toHaveCSS("opacity", "1");
  await expect(localOperators.nth(1)).toHaveCSS("opacity", "1");
  await expect(localOperators.nth(0)).toHaveAttribute(
    "data-kp-equation-motion-path-variant",
    "arc-above"
  );
  await expect(localOperators.nth(1)).toHaveAttribute(
    "data-kp-equation-motion-path-variant",
    "arc-below"
  );

  await scrubber.fill("0.75");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-transition-id",
    /resolve-sum-terms/
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-motif",
    "merge-fan-in"
  );
  const localInputs = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id]'
  );
  await expect(localInputs).toHaveCount(5);
  expect(await localInputs.evaluateAll((elements) => elements.some((element) =>
    element.getAttribute("data-kp-equation-motion-path-variant")?.startsWith("arc-")
  ))).toBe(true);

  await scrubber.fill("1");
  const resultTerms = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*=".derived.term."]'
  );
  await expect(resultTerms).toHaveCount(2);
  await expect(resultTerms.nth(0)).toHaveCSS("opacity", "1");
  await expect(resultTerms.nth(1)).toHaveCSS("opacity", "1");
});

test("antiderivative power rule branches the exponent before quotient settlement", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.animation.generated.calculus.integral.power-rule-quadratic"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const transition = player.locator("[data-kp-editor-equation-transition-id]");

  await scrubber.fill("0.25");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-transition-id",
    /expand-integral-power-rule/
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-semantic-motion",
    "active"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-motif",
    "copy-fan-out"
  );
  const exponentCopies = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*=".expanded."][data-kp-motion-id*="-exponent"]'
  );
  await expect(exponentCopies).toHaveCount(2);
  await expect(exponentCopies.nth(0)).toHaveCSS("opacity", "1");
  await expect(exponentCopies.nth(1)).toHaveCSS("opacity", "1");
  await expect(exponentCopies.nth(0)).toHaveAttribute(
    "data-kp-equation-motion-path-variant",
    "arc-above"
  );
  await expect(exponentCopies.nth(1)).toHaveAttribute(
    "data-kp-equation-motion-path-variant",
    "arc-below"
  );
  const increments = transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*="-increment"]'
  );
  await expect(increments).toHaveCount(2);
  expect(await increments.evaluateAll((elements) => elements.every((element) => {
    const opacity = Number(getComputedStyle(element).opacity);
    return opacity > 0 && opacity < 1;
  }))).toBe(true);

  await scrubber.fill("0.75");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-transition-id",
    /resolve-integral-power-rule/
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-motif",
    "merge-fan-in"
  );
  const resolvingInputs = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id]'
  );
  await expect(resolvingInputs).toHaveCount(6);
  expect(await resolvingInputs.evaluateAll((elements) => elements.filter((element) =>
    element.getAttribute("data-kp-equation-motion-path-variant")?.startsWith("arc-")
  ).length)).toBeGreaterThanOrEqual(3);
  await expect(transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".constant"]'
  )).toHaveCSS("opacity", "0");

  await scrubber.fill("1");
  await expect(transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".constant"]'
  )).toHaveCSS("opacity", "1");
  await expect(transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".base"]'
  )).toHaveCSS("opacity", "1");
});

test("matrix-vector family animation visibly resolves the result vector", async ({ page }) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.matrix-vector.basic"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const transition = player.locator("[data-kp-editor-equation-transition-id]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  await scrubber.fill("0.18");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-matrix-vector-composition",
    /matrix-vector/
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-matrix-vector-active-row",
    "0"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-matrix-vector-duration-ms",
    String(KP_MATRIX_LINEAR_MAP_DURATION_MS)
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-matrix-vector-semantic-action-count",
    "2"
  );
  await expect(transition.locator('[data-kp-editor-matrix-vector-row="0"]'))
    .toHaveAttribute(
      "data-kp-editor-matrix-vector-intermediate-object-id",
      /intermediate\.row-dot-product\.0$/
    );
  await expect(transition.locator('[data-kp-editor-matrix-vector-row="0"]'))
    .toContainText("2×4+1×5=13");

  await scrubber.fill("0.52");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-matrix-vector-resolved-through",
    "0"
  );
  await expect(transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*=".result.component.0"]'
  )).toHaveCSS("opacity", "1");
  await expect(transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*=".result.component.1"]'
  )).toHaveCSS("opacity", "0");

  await scrubber.fill("1");
  await expect(player.locator("[data-kp-editor-equation-target] [data-kp-editor-equation-object-id]"))
    .toHaveAttribute(
      "data-kp-editor-equation-object-id",
      "expression.generated.linear-algebra.matrix-vector.two-by-two.result"
    );
  await expect(player.locator("[data-kp-editor-equation-target]"))
    .toContainText("1315");
  await expect(player.locator("[data-kp-editor-equation-transition-id]"))
    .toHaveAttribute("data-kp-editor-equation-semantic-motion", "active");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-matrix-vector-source-opacity",
    "0"
  );
  await expect(transition.locator(
    "[data-kp-editor-equation-source] [data-kp-motion-id]"
  ).first())
    .toHaveCSS("opacity", "0");
  await expect(player.locator("[data-kp-editor-equation-target] .mopen[data-kp-motion-id]"))
    .toHaveCount(1);
});

test("matrix-matrix family animation visibly resolves the result matrix", async ({ page }) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.matrix-matrix.basic"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const transition = player.locator("[data-kp-editor-equation-transition-id]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-matrix-matrix-composition",
    /matrix-matrix/
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-matrix-matrix-duration-ms",
    "4400"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-matrix-matrix-semantic-action-count",
    "4"
  );
  await scrubber.fill("0.14");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-matrix-matrix-active-cell",
    "0"
  );
  await expect(transition.locator('[data-kp-editor-matrix-matrix-cell="0"]'))
    .toHaveAttribute(
      "data-kp-editor-matrix-matrix-intermediate-object-id",
      /intermediate\.cell-dot-product\.0\.0$/
    );
  await expect(transition.locator('[data-kp-editor-matrix-matrix-cell="0"]'))
    .toContainText("1×2+2×1=4");

  await scrubber.fill("0.28");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-matrix-matrix-resolved-through",
    "0"
  );
  await expect(transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*=".result.matrix.entry.0.0"]'
  )).toHaveCSS("opacity", "1");
  await expect(transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*=".result.matrix.entry.0.1"]'
  )).toHaveCSS("opacity", "0");

  await scrubber.fill("1");
  await expect(player.locator("[data-kp-editor-equation-target] [data-kp-editor-equation-object-id]"))
    .toHaveAttribute(
      "data-kp-editor-equation-object-id",
      "expression.generated.linear-algebra.matrix-matrix.two-by-two.result"
    );
  await expect(player.locator("[data-kp-editor-equation-target]"))
    .toContainText("41048");
  await expect(player.locator("[data-kp-editor-equation-transition-id]"))
    .toHaveAttribute("data-kp-editor-equation-semantic-motion", "active");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-matrix-matrix-source-opacity",
    "0"
  );
  await expect(player.locator("[data-kp-editor-equation-target] [data-kp-motion-id]"))
    .toHaveCount(6);
});

test("dot-product traversal follows semantic indices and preserves accumulated products", async ({
  page
}) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.animation.generated.linear-algebra.dot-product.three-vector"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const stage = player.locator("[data-kp-editor-equation-stage]");
  await stage.evaluate((element) => {
    element.dataset["kpDotProductStageProbe"] = "persistent";
  });

  await scrubber.fill("0.18");
  let transition = player.locator("[data-kp-editor-equation-transition-id]");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-motif",
    "dot-product-accumulate"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-traversal-order",
    "0 1 2"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-active-contribution-indices",
    "0"
  );
  const contribution0 = transition.locator(
    '[data-kp-editor-dot-product-contribution="0"]'
  );
  expect(Number(await contribution0.evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeGreaterThan(0);
  await expect(transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*="result.scalar"]'
  )).toHaveCSS("opacity", "0");

  await scrubber.fill("0.25");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-active-contribution-indices",
    "0 1"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-accumulated-through-index",
    "0"
  );
  await expect(transition.locator(
    "[data-kp-editor-dot-product-accumulation]"
  )).toContainText("4");
  await expect(contribution0).toHaveAttribute(
    "data-kp-editor-dot-product-product-object-id",
    /intermediate\.product\.0$/
  );
  await expect(transition.locator(
    "[data-kp-editor-dot-product-accumulation]"
  )).toHaveAttribute(
    "data-kp-editor-dot-product-partial-sum-object-id",
    /intermediate\.partial-sum\.0$/
  );

  await scrubber.fill("0.33");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-active-contribution-indices",
    "1 2"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-accumulated-through-index",
    "1"
  );
  await expect(transition.locator(
    "[data-kp-editor-dot-product-accumulation]"
  )).toContainText("4+10=14");
  await expect(transition.locator(
    "[data-kp-editor-dot-product-accumulation]"
  )).toHaveAttribute(
    "data-kp-editor-dot-product-partial-sum-object-id",
    /intermediate\.partial-sum\.1$/
  );
  await expect(contribution0).toHaveAttribute(
    "data-kp-editor-dot-product-contribution-status",
    "accumulated"
  );
  expect(Number(await contribution0.evaluate(
    (element) => getComputedStyle(element).opacity
  ))).toBeGreaterThan(0);

  await scrubber.fill("0.42");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-active-contribution-indices",
    "2"
  );
  await expect(transition.locator(
    "[data-kp-editor-dot-product-accumulation]"
  )).toContainText("4+10+18=32");
  const contributionOpacities = await transition.locator(
    "[data-kp-editor-dot-product-contribution]"
  ).evaluateAll((elements) =>
    elements.map((element) => Number(getComputedStyle(element).opacity))
  );
  expect(contributionOpacities[0]).toBeGreaterThan(0);
  expect(contributionOpacities[1]).toBeGreaterThan(0);
  expect(contributionOpacities[2]).toBe(1);
  await expect(player.locator("[data-kp-editor-animation-narration]"))
    .toContainText("Pair 3");

  await scrubber.fill("0.85");
  const sourceOpacity = Number(await transition.locator(
    "[data-kp-editor-equation-source] [data-kp-motion-id]"
  ).first().evaluate((element) => getComputedStyle(element).opacity));
  const targetOpacity = Number(await transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*="result.scalar"]'
  ).evaluate((element) => getComputedStyle(element).opacity));
  expect(sourceOpacity).toBeGreaterThan(0);
  expect(sourceOpacity).toBeLessThan(1);
  expect(targetOpacity).toBeGreaterThan(0);
  expect(targetOpacity).toBeLessThan(1);
  await expect(player.locator("[data-kp-editor-animation-narration]"))
    .toContainText("accumulate to 32");

  await scrubber.fill("1");
  await expect(transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id*="result.scalar"]'
  )).toHaveCSS("opacity", "1");
  await expect(transition.locator(
    "[data-kp-editor-equation-source] [data-kp-motion-id]"
  ).first()).toHaveCSS("opacity", "0");
  await expect(transition.locator(
    "[data-kp-editor-dot-product-shared-shadow]"
  )).toHaveCount(0);
  await expect(transition.locator(
    "[data-kp-editor-dot-product-contribution]"
  ).first()).toHaveCSS("opacity", "0");
  await expect(stage).toHaveAttribute(
    "data-kp-dot-product-stage-probe",
    "persistent"
  );
});

test("every pure equation descriptor renders visible KaTeX at start, midpoint, and end", async ({
  page
}) => {
  test.setTimeout(90_000);
  await page.goto(editorUrl);

  const descriptorIds = await page.locator('[data-action="set-editor-animation"] option')
    .evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
  let checked = 0;

  for (const descriptorId of descriptorIds) {
    await page.locator('[data-action="set-editor-animation"]').selectOption(descriptorId);
    const library = page.locator("[data-kp-editor-animation-library]");
    if (await library.getAttribute("data-kp-editor-animation-surface") !== "equation") {
      continue;
    }

    checked += 1;
    const player = page.locator("[data-kp-editor-animation-player]");
    const slot = player.locator('[data-kp-editor-animation-surface-slot="equation"]');
    await expect(slot, descriptorId).toHaveAttribute(
      "data-kp-editor-animation-adapter-id",
      "editor-animation-surface.equation.katex"
    );

    for (const progress of ["0", "0.5", "1"]) {
      await player.locator('[data-action="seek-editor-animation"]').fill(progress);
      await expect(player.locator("[data-kp-editor-equation-stage]"), `${descriptorId} @ ${progress}`)
        .toHaveCount(1);
      await expect(player.locator("[data-kp-editor-equation-stage] .katex").first())
        .toBeAttached();
      await expect(player.locator("[data-kp-editor-equation-unavailable]"))
        .toHaveCount(0);
    }
  }

  expect(checked).toBe(33);
});

test("graph animations mount the shared semantic SVG viewport", async ({ page }) => {
  await page.goto(editorUrl);
  await page.locator('[data-action="set-editor-animation"]').selectOption(
    "editor-animation.sample.animation.derivative-rules.tangent-graph"
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  const slot = player.locator('[data-kp-editor-animation-surface-slot="graph"]');
  await expect(slot).toHaveAttribute(
    "data-kp-editor-animation-adapter-id",
    "editor-animation-surface.graph.svg"
  );
  await expect(slot.locator("[data-kp-editor-graph-svg]")).toBeVisible();
  await expect(slot.locator("[data-kp-editor-graph-axis]")).toHaveCount(2);
  await player.locator('[data-action="seek-editor-animation"]').fill("0.5");
  await expect(slot.locator("[data-kp-editor-graph-svg]"))
    .toHaveAttribute("data-kp-editor-graph-progress", "0.5");
});

test("graph runtime adapters render visible geometry for each graph animation", async ({
  page
}) => {
  await page.goto(editorUrl);
  const player = page.locator("[data-kp-editor-animation-player]");
  const slot = player.locator('[data-kp-editor-animation-surface-slot="graph"]');
  const cases = [
    {
      descriptorId: "editor-animation.sample.animation.vector-add-scale.basic",
      selector: "[data-kp-editor-graph-vector]"
    },
    {
      descriptorId: "editor-animation.sample.animation.derivative-rules.tangent-graph",
      selector: "[data-kp-editor-graph-tangent]"
    },
    {
      descriptorId: "editor-animation.sample.animation.integral-ftc.area-sweep",
      selector: "[data-kp-editor-graph-area]"
    },
    {
      descriptorId: "editor-animation.sample.animation.dot-projection.basic",
      selector: "[data-kp-editor-graph-projection]",
      vertical: true
    }
  ];

  for (const graphCase of cases) {
    await page.locator('[data-action="set-editor-animation"]').selectOption(
      graphCase.descriptorId
    );
    await player.locator('[data-action="seek-editor-animation"]').fill("0.5");
    await expect(slot, graphCase.descriptorId).toHaveAttribute(
      "data-kp-editor-animation-adapter-id",
      "editor-animation-surface.graph.svg"
    );
    const geometry = slot.locator(graphCase.selector);
    await expect(geometry, graphCase.descriptorId).toBeAttached();
    if (graphCase.vertical === true) {
      await expect(geometry).toHaveAttribute("y1", /\d/);
      await expect(geometry).toHaveAttribute("y2", /\d/);
    } else {
      await expect(geometry).toBeVisible();
    }
  }
});

test("vector scaling visibly travels from its source to transformed coordinates", async ({
  page
}) => {
  await page.goto(`${editorUrl}&animation=editor-animation.sample.animation.vector-add-scale.basic`);
  const player = page.locator("[data-kp-editor-animation-player]");
  const vector = player.locator("[data-kp-editor-graph-vector]");
  await expect(player.locator("[data-kp-editor-graph-vector-source]")).toBeVisible();
  await expect(vector).toHaveAttribute("data-kp-editor-graph-vector-coordinates", "1,2");
  const startY = Number(await vector.getAttribute("y2"));

  await player.locator('[data-action="seek-editor-animation"]').fill("1");
  await expect(vector).toHaveAttribute("data-kp-editor-graph-vector-coordinates", "2,6");
  expect(Number(await vector.getAttribute("y2"))).toBeLessThan(startY);
});

test("the finite quotient and secant converge together to the derivative and tangent", async ({
  page
}) => {
  await page.goto(`${editorUrl}&animation=editor-animation.sample.animation.derivative-rules.tangent-graph`);
  const player = page.locator("[data-kp-editor-animation-player]");
  const secant = player.locator("[data-kp-editor-graph-secant]");
  const anchor = player.locator("[data-kp-editor-graph-anchor-point]");
  const moving = player.locator("[data-kp-editor-graph-secant-point]");
  const quotient = player.locator("[data-kp-editor-graph-difference-quotient]");
  const result = player.locator("[data-kp-editor-graph-derivative-expression]");
  await expect(quotient.locator(".katex")).toBeVisible();
  await expect(quotient).toHaveAttribute(
    "data-kp-latex",
    "m_{\\mathrm{sec}}(h)=\\frac{f(a+h)-f(a)}{h}"
  );
  await expect(result.locator(".katex")).toBeVisible();
  await expect(result).toHaveAttribute(
    "data-kp-latex",
    "h\\to 0\\quad\\Longrightarrow\\quad m_{\\mathrm{sec}}(h)\\to f'(1)=3"
  );
  await expect(player.locator(".editor-graph-stage__label")).toHaveCount(0);
  await expect(player.locator(".editor-graph-stage__annotation")).toHaveCount(0);
  await expect(secant).toHaveAttribute("data-kp-editor-graph-secant-h", "1");
  await expect(secant).toHaveAttribute("data-kp-editor-graph-secant-slope", "7");
  await expect(anchor).toHaveAttribute("data-kp-editor-graph-tangent-x", "1");
  await expect(moving).toHaveAttribute("data-kp-editor-graph-secant-x", "2");
  const startX = Number(await moving.getAttribute("cx"));

  await player.locator('[data-action="seek-editor-animation"]').fill("1");
  await expect(secant).toHaveAttribute("data-kp-editor-graph-secant-h", "0");
  await expect(secant).toHaveAttribute("data-kp-editor-graph-secant-slope", "3");
  await expect(moving).toHaveAttribute("data-kp-editor-graph-secant-x", "1");
  await expect(player.locator("[data-kp-editor-graph-tangent-target]"))
    .toHaveAttribute("data-kp-editor-graph-tangent-slope", "3");
  expect(Number(await moving.getAttribute("cx"))).toBeLessThan(startX);
});

test("the integral area and moving upper bound visibly sweep together", async ({ page }) => {
  await page.goto(`${editorUrl}&animation=editor-animation.sample.animation.integral-ftc.area-sweep`);
  const player = page.locator("[data-kp-editor-animation-player]");
  const area = player.locator("[data-kp-editor-graph-area]");
  const bound = player.locator("[data-kp-editor-graph-area-bound]");
  await expect(area).toHaveAttribute("data-kp-editor-graph-area-value", "0");
  await expect(bound).toHaveAttribute("data-kp-editor-graph-upper-bound", "0");
  const startX = Number(await bound.getAttribute("x1"));

  await player.locator('[data-action="seek-editor-animation"]').fill("1");
  await expect(area).toHaveAttribute("data-kp-editor-graph-area-value", "9");
  await expect(bound).toHaveAttribute("data-kp-editor-graph-upper-bound", "3");
  await expect(player.locator("[data-kp-editor-graph-area-label]")).toHaveText("Area 9.00");
  expect(Number(await bound.getAttribute("x1"))).toBeGreaterThan(startX);
});

test("dot projection visibly drops the source point onto the target vector", async ({ page }) => {
  await page.goto("/?artifact=animation.dot-projection.basic");
  const player = page.locator(
    '[data-kp-editor-animation-player][data-kp-editor-animation-id="animation.dot-projection.basic"]'
  );
  const projection = player.locator("[data-kp-editor-graph-projection]");
  const point = player.locator("[data-kp-editor-graph-projection-point]");
  await expect(projection).toHaveAttribute("data-kp-editor-graph-drop-point", "4,2");
  await expect(point).toHaveAttribute("data-kp-editor-graph-dot-product", "6");
  const startY = Number(await projection.getAttribute("y2"));

  await player.locator('[data-action="seek-editor-animation"]').fill("1");
  await expect(projection).toHaveAttribute("data-kp-editor-graph-drop-point", "3,3");
  expect(Number(await projection.getAttribute("y2"))).toBeLessThan(startY);
});

test("graph annotations stay synchronized with the visible runtime geometry", async ({ page }) => {
  const cases = [
    ["editor-animation.sample.animation.vector-add-scale.basic", "v(t) = (1, 2)", "v(t) = (2, 6)"],
    ["editor-animation.sample.animation.integral-ftc.area-sweep", "b = 0 · area = 0", "b = 3 · area = 9"]
  ] as const;

  for (const [descriptorId, start, end] of cases) {
    await page.goto(`${editorUrl}&animation=${descriptorId}`);
    const player = page.locator("[data-kp-editor-animation-player]");
    const annotation = player.locator("[data-kp-editor-graph-annotation]");
    await expect(annotation).toHaveText(start);
    await player.locator('[data-action="seek-editor-animation"]').fill("1");
    await expect(annotation).toHaveText(end);
  }
});

test("migrated equation families keep semantic token motion active forward and backward", async ({
  page
}) => {
  test.setTimeout(90_000);
  await page.goto(editorUrl);
  const descriptorIds = [
    "editor-animation.animation.linear-solve.solve-x",
    "editor-animation.sample.animation.fraction-simplification.basic",
    "editor-animation.sample.animation.exponent-combine.square-as-product",
    "editor-animation.sample.animation.radical-rewrite.square-root-as-power",
    "editor-animation.sample.animation.function-wrap.apply-f",
    "editor-animation.sample.animation.distribution.expand-a-sum",
    "editor-animation.sample.animation.factoring.factor-common-a",
    "editor-animation.sample.animation.inequality.sign-flip.basic",
    "editor-animation.sample.animation.matrix-vector.basic",
    "editor-animation.sample.animation.matrix-matrix.basic"
  ];

  for (const descriptorId of descriptorIds) {
    await page.locator('[data-action="set-editor-animation"]').selectOption(descriptorId);
    const player = page.locator("[data-kp-editor-animation-player]");
    const scrubber = player.locator('[data-action="seek-editor-animation"]');
    await scrubber.fill("0.43");
    let transition = player.locator("[data-kp-editor-equation-transition-id]");
    await expect(transition).toHaveAttribute(
      "data-kp-editor-equation-semantic-status",
      "ready"
    );
    await expect(transition).toHaveAttribute(
      "data-kp-editor-equation-semantic-motion",
      "active"
    );
    expect(await transition.locator("[data-kp-motion-id]").count()).toBeGreaterThan(1);

    await player.getByRole("button", { name: "Rewind animation" }).click();
    await expect(player).toHaveAttribute("data-kp-editor-animation-direction", "rewind");
    await player.getByRole("button", { name: "Pause animation" }).click();
    await scrubber.fill("0.43");
    transition = player.locator("[data-kp-editor-equation-transition-id]");
    await expect(transition).toHaveAttribute(
      "data-kp-editor-equation-semantic-motion",
      "active"
    );
    await expect(transition).toHaveAttribute(
      "data-kp-editor-equation-semantic-progress",
      /^(?!0$|1$)\d*\.?\d+$/
    );
  }
});

test("accepted additive-identity draft folds and absorbs its identity bundle", async ({ page }) => {
  await page.goto(`${editorUrl}&animation=editor-animation.animation.generated.add-zero`);
  const player = page.locator("[data-kp-editor-animation-player]");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-id",
    "animation.generated.add-zero"
  );
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  const transition = player.locator("[data-kp-editor-equation-transition-id]");
  await scrubber.fill("0.12");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-motif",
    "simplify-into"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-identity-absorption-choreography",
    "absorb-additive-zero"
  );
  await expect(
    transition.locator('[data-kp-editor-identity-absorption-focus-role="absorb-additive-zero"]')
  ).toHaveCount(2);

  await scrubber.fill("0.5");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-equation-semantic-motion",
    "active"
  );
  await expect(transition.locator("[data-kp-motion-id]")).toHaveCount(8);
  await expect(transition.locator("[data-kp-editor-equation-source]")).toContainText("x+0=4");
  await expect(transition.locator("[data-kp-editor-equation-target]")).toContainText("x=4");
  const plus = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id]:has-text("+")'
  );
  const zero = transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id]:has-text("0")'
  );
  await expect(plus).toHaveAttribute("data-kp-equation-motion-path-variant", "arc-above");
  await expect(zero).toHaveAttribute("data-kp-equation-motion-path-variant", "arc-below");
  expect(await plus.getAttribute("style")).not.toEqual(await zero.getAttribute("style"));

  await scrubber.fill("0.88");
  expect(Number(await plus.evaluate((element) => getComputedStyle(element).opacity))).toBeLessThan(0.1);
  expect(Number(await zero.evaluate((element) => getComputedStyle(element).opacity))).toBeLessThan(0.1);
  await expect(transition.locator("[data-kp-editor-equation-target]")).toContainText("x=4");
});

test("generated substitution transmits a persistent value along semantic paths", async ({ page }) => {
  await page.goto(`${editorUrl}&animation=editor-animation.animation.generated.substitute-three`);
  const player = page.locator("[data-kp-editor-animation-player]");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-id",
    "animation.generated.substitute-three"
  );
  await player.locator('[data-action="seek-editor-animation"]').fill("0.58");
  const transition = player.locator("[data-kp-editor-equation-transition-id]");
  await expect(transition).toHaveAttribute("data-kp-editor-equation-motif", "substitute");
  await expect(transition.locator("[data-kp-editor-equation-source]")).toContainText("3⇒x+2");
  await expect(transition.locator("[data-kp-editor-equation-target]")).toContainText("3⇒3+2");
  await expect(transition.locator('[data-kp-equation-lineage-path-id]')).toHaveCount(2);
  await expect(transition.locator('[data-kp-equation-motion-path-variant="arc-above"]')).toHaveCount(1);
  await expect(transition.locator('[data-kp-equation-motion-path-variant="arc-below"]')).toHaveCount(1);
});

test("provisional incorrect steps remain anchored to the trusted state with an accessible cue", async ({
  page
}) => {
  await page.goto(
    `${editorUrl}&animation=editor-animation.animation.generated.substitute-three.provisional-incorrect`
  );
  const player = page.locator("[data-kp-editor-animation-player]");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-id",
    "animation.generated.substitute-three.provisional-incorrect"
  );
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  await scrubber.fill("1");
  const transition = player.locator("[data-kp-editor-equation-transition-id]");
  await expect(transition).toHaveAttribute(
    "data-kp-editor-epistemic-branch-status",
    "provisional"
  );
  await expect(transition).toHaveAttribute(
    "data-kp-editor-epistemic-settlement",
    "held-provisional"
  );
  const cue = transition.locator("[data-kp-editor-epistemic-branch-cue]");
  await expect(cue).toHaveAttribute("role", "status");
  await expect(cue).toHaveAttribute("aria-live", "polite");
  await expect(cue).toContainText("Provisional step");
  await expect(cue).toContainText("Awaiting semantic validation");
  await expect(transition.locator("[data-kp-editor-equation-source]"))
    .toContainText("3⇒x+2");
  await expect(transition.locator("[data-kp-editor-equation-target]"))
    .toContainText("3⇒3+3");
  const trustedOpacity = Number(await transition.locator(
    '[data-kp-editor-equation-source] [data-kp-motion-id$=".x"]'
  ).evaluate((element) => getComputedStyle(element).opacity));
  const proposedOpacity = Number(await transition.locator(
    '[data-kp-editor-equation-target] [data-kp-motion-id$=".two"]'
  ).evaluate((element) => getComputedStyle(element).opacity));
  expect(trustedOpacity).toBeGreaterThan(0);
  expect(proposedOpacity).toBeLessThan(1);

  await player.locator(
    "[data-kp-editor-animation-accessibility-control]"
  ).selectOption("reduced-motion");
  await expect(cue).toBeVisible();
  await expect(cue).toContainText("Provisional step");
});

test("generated semantic diagram renders incremental SVG lifecycles on the shared player", async ({
  page
}) => {
  await page.goto(`${editorUrl}&animation=editor-animation.animation.generated.pipeline-diagram`);
  const player = page.locator("[data-kp-editor-animation-player]");
  await expect(player).toHaveAttribute(
    "data-kp-editor-animation-id",
    "animation.generated.pipeline-diagram"
  );
  const scrubber = player.locator('[data-action="seek-editor-animation"]');
  await scrubber.fill("0.5");
  const diagram = player.locator("[data-kp-editor-diagram-svg]");
  await expect(diagram).toBeVisible();
  await expect(diagram).toHaveAttribute("data-kp-editor-diagram-progress", "0.5");
  await expect(diagram.locator('[data-kp-diagram-node="after.transform"]')).toHaveAttribute(
    "data-kp-diagram-opacity",
    "0.5"
  );
  await expect(diagram.locator('[data-kp-diagram-edge="before.direct"]')).toHaveAttribute(
    "data-kp-diagram-relation",
    "fan-out"
  );
  await expect(diagram.locator('[data-kp-diagram-edge="after.into-transform"]')).toHaveAttribute(
    "data-kp-diagram-opacity",
    "0.5"
  );

  await player.getByRole("button", { name: "Rewind animation" }).click();
  await expect(player).toHaveAttribute("data-kp-editor-animation-direction", "rewind");
  await player.getByRole("button", { name: "Pause animation" }).click();
  await scrubber.fill("0.75");
  await expect(player.locator("[data-kp-editor-diagram-svg]")).toHaveAttribute(
    "data-kp-editor-diagram-progress",
    "0.25"
  );
});
