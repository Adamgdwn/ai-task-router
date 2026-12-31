import { defaultFinalApprovalRouteStep, defaultPolicies } from "../../domain/defaults/defaultPolicies";
import { createEverydayToolModel } from "../../domain/defaults/everydayToolCatalog";
import { defaultSources } from "../../domain/defaults/defaultSources";
import { generateRouteCandidates, type RouteCandidate, type RouteCandidateGenerationResult } from "../../domain/routing/candidateGeneration";
import { evaluateHardGates, type HardGateResult } from "../../domain/routing/hardGates";
import { decomposeTask } from "../../domain/routing/taskDecomposition";
import {
  buildToolModeCatalog,
  modeEstimateAnchorsForRouteStep,
  toolModeCapabilityForRole,
} from "../../domain/routing/toolModeCatalog";
import { routeStepSchema } from "../../domain/schemas";
import type { ModelInventoryItem, SourcePermission, TaskIntake } from "../../domain/types";
import { routeReadyModels } from "../fixtures/routeReadyModels";

const createdAt = "2026-07-03T14:00:37-06:00";

function buildTask(overrides: Partial<TaskIntake> = {}): TaskIntake {
  const sourcePermissions = overrides.sourcePermissions ?? defaultSources;

  return {
    id: "task-route-candidates-001",
    title: "Prepare a route candidate fixture",
    description: "Create a local recommendation plan without calling external providers.",
    dmaicPhase: "define",
    lifecycleStage: "draft",
    knowledgeWorkType: "writing",
    outputType: "draft",
    qualityBar: "standard",
    sensitivityClass: "public",
    requiresCurrentFacts: false,
    requiresCitations: false,
    publicFacing: false,
    costPreference: "balanced",
    energyPreference: "balanced",
    sourcePermissions,
    requestedSourceIds: sourcePermissions.map((source) => source.id),
    createdAt,
    ...overrides,
  };
}

function generateForTask(
  task: TaskIntake,
  models: ModelInventoryItem[] = routeReadyModels,
): { hardGateResult: HardGateResult; candidateResult: RouteCandidateGenerationResult } {
  const hardGateResult = evaluateHardGates({ task, models });
  const candidateResult = generateRouteCandidates({
    task,
    models,
    policies: defaultPolicies,
    hardGateResult,
    finalApprovalRouteStep: defaultFinalApprovalRouteStep,
  });

  return { hardGateResult, candidateResult };
}

function requireCandidate(result: RouteCandidateGenerationResult, strategy: RouteCandidate["strategy"]) {
  const candidate = result.candidates.find((routeCandidate) => routeCandidate.strategy === strategy);

  if (!candidate) {
    throw new Error(`Expected ${strategy} candidate to exist.`);
  }

  return candidate;
}

function expectValidRouteSteps(candidate: RouteCandidate) {
  for (const step of candidate.steps) {
    expect(routeStepSchema.parse(step)).toEqual(step);
  }
}

describe("route candidate generation", () => {
  it("generates stable lean, balanced, and premium candidates for simple public writing", () => {
    const task = buildTask({
      id: "task-public-writing",
      title: "Draft a public FAQ answer",
      requestedSourceIds: ["web", "github"],
    });

    const { candidateResult } = generateForTask(task);

    expect(candidateResult.unavailable).toEqual([]);
    expect(candidateResult.candidates.map((candidate) => candidate.strategy)).toEqual(["lean", "balanced", "premium"]);

    const lean = requireCandidate(candidateResult, "lean");
    const balanced = requireCandidate(candidateResult, "balanced");
    const premium = requireCandidate(candidateResult, "premium");

    expect(lean).toMatchObject({
      id: "route-task-public-writing-lean",
      label: "Lean route",
      estimatedCostLevel: "low",
      estimatedEffortLevel: "low",
    });
    expect(lean.steps).toEqual([
      expect.objectContaining({
        id: "route-task-public-writing-lean-execution",
        kind: "model",
        modelId: "user-free-small-model",
        workRole: "execution",
        modeLabel: expect.stringContaining("direct execution"),
        sourceIds: ["web", "github"],
      }),
    ]);
    expect(balanced.steps).toEqual([
      expect.objectContaining({ modelId: "user-mid-synthesis-model", workRole: "execution" }),
    ]);
    expect(premium.steps).toEqual([
      expect.objectContaining({ modelId: "user-frontier-quality-model", workRole: "execution" }),
    ]);
    expect(candidateResult.candidates.flatMap((candidate) => candidate.steps)).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ workRole: "prompt-design" })]),
    );

    for (const candidate of candidateResult.candidates) {
      expect(candidate.summary).not.toMatch(/score|scoring|weighted/i);
      expectValidRouteSteps(candidate);
    }
  });

  it("routes a rough plan through researched scope, strong synthesis, and a light action handoff", () => {
    const manualReviewModel = routeReadyModels.find((model) => model.id === "manual-human-review");
    if (!manualReviewModel) {
      throw new Error("Manual review model is required for this test.");
    }
    const models = [
      manualReviewModel,
      createEverydayToolModel({
        id: "chatgpt-go",
        providerId: "chatgpt",
        accountId: "go",
        frequencyId: "daily",
      }),
      createEverydayToolModel({
        id: "perplexity-free",
        providerId: "perplexity",
        accountId: "basic",
        frequencyId: "weekly",
      }),
      createEverydayToolModel({
        id: "copilot-free",
        providerId: "copilot",
        accountId: "basic",
        frequencyId: "weekly",
      }),
    ] satisfies ModelInventoryItem[];
    const task = buildTask({
      id: "task-straightforward-plan",
      title: "Plan a community open house",
      description:
        "Create a practical plan for a community open house with responsibilities, dependencies, risks, review points, and the first action.",
      knowledgeWorkType: "planning",
      outputType: "plan",
      qualityBar: "standard",
      requiresCurrentFacts: false,
      requiresCitations: false,
      requestedSourceIds: [],
    });

    const { candidateResult } = generateForTask(task, models);
    const balanced = requireCandidate(candidateResult, "balanced");

    expect(balanced.steps.map((step) => step.workRole)).toEqual([
      "scope-framing",
      "plan-synthesis",
      "next-action",
    ]);
    expect(balanced.steps[0]).toMatchObject({
      modelId: "perplexity-free",
      modeId: "perplexity-free:sonar-research",
      kind: "research",
      sourceIds: [],
      instruction: expect.stringContaining("turn the rough request into an execution-ready scope"),
    });
    expect(balanced.steps[0]?.instruction).toContain(
      "No outside source is approved, so frame the scope from the request only",
    );
    expect(balanced.steps[1]).toMatchObject({
      modelId: "chatgpt-go",
      modeId: "chatgpt-go:prompt-reasoning",
      workRole: "plan-synthesis",
      instruction: expect.stringContaining("produce the actual plan"),
    });
    expect(balanced.steps[1]?.instruction).toContain("responsibilities and owners");
    expect(balanced.steps[1]?.instruction).toContain("dependencies and ordering");
    expect(balanced.steps[1]?.instruction).toContain("risks and responses");
    expect(balanced.steps[1]?.instruction).not.toContain("Run the approved master prompt");
    expect(balanced.steps[2]).toMatchObject({
      modelId: "copilot-free",
      workRole: "next-action",
      instruction: expect.stringContaining("do not reopen the scope or redo the heavy reasoning"),
    });

    const simpleTask = buildTask({
      id: "task-simple-rewrite-same-tools",
      title: "Rewrite one paragraph",
      description: "Rewrite this paragraph in plain language.",
      knowledgeWorkType: "writing",
      outputType: "draft",
      qualityBar: "quick",
      requestedSourceIds: [],
    });
    const simpleBalanced = requireCandidate(generateForTask(simpleTask, models).candidateResult, "balanced");

    expect(simpleBalanced.steps).toEqual([
      expect.objectContaining({
        modelId: "chatgpt-go",
        modeId: "chatgpt-go:execution-fast",
        workRole: "execution",
      }),
    ]);
    expect(simpleBalanced.steps[0]?.modeId).not.toBe(balanced.steps[1]?.modeId);
  });

  it("uses only allowed confidential sources and skips blocked model options", () => {
    const task = buildTask({
      id: "task-confidential-synthesis",
      title: "Summarize confidential planning notes",
      knowledgeWorkType: "synthesis",
      outputType: "brief",
      sensitivityClass: "confidential",
      requestedSourceIds: ["local-files", "uploaded-documents", "web"],
    });

    const { hardGateResult, candidateResult } = generateForTask(task);
    const blockedModelIds = new Set(hardGateResult.blockedModels.map((block) => block.id));
    const blockedSourceIds = new Set(hardGateResult.blockedSources.map((block) => block.id));

    expect(hardGateResult.allowedSourceIds).toEqual(["local-files", "uploaded-documents"]);
    expect(blockedModelIds).toContain("user-free-small-model");
    expect(blockedSourceIds).toContain("web");

    expect(requireCandidate(candidateResult, "lean").steps[0]).toMatchObject({
      kind: "manual",
      modelId: "manual-human-review",
      sourceIds: ["local-files", "uploaded-documents"],
    });
    expect(requireCandidate(candidateResult, "balanced").steps[0]?.sourceIds).toEqual([
      "local-files",
      "uploaded-documents",
    ]);
    expect(requireCandidate(candidateResult, "premium").steps[0]?.sourceIds).toEqual([
      "local-files",
      "uploaded-documents",
    ]);

    for (const candidate of candidateResult.candidates) {
      expectValidRouteSteps(candidate);
      for (const step of candidate.steps) {
        if (step.modelId) {
          expect(blockedModelIds.has(step.modelId)).toBe(false);
        }
        for (const sourceId of step.sourceIds) {
          expect(blockedSourceIds.has(sourceId)).toBe(false);
        }
      }
    }
  });

  it("adds manual research steps for current-facts and citation tasks when research support is allowed", () => {
    const task = buildTask({
      id: "task-current-facts",
      title: "Research current public facts",
      knowledgeWorkType: "research",
      outputType: "answer",
      requiresCurrentFacts: true,
      requiresCitations: true,
      requestedSourceIds: ["web"],
    });

    const { hardGateResult, candidateResult } = generateForTask(task);

    expect(hardGateResult.warnings.some((warning) => warning.reasonCode === "research-context-missing")).toBe(false);

    for (const candidate of candidateResult.candidates) {
      expect(candidate.steps[0]).toMatchObject({
        id: `${candidate.id}-evidence-check`,
        kind: "research",
        modelId: "user-research-tool",
        workRole: "evidence-check",
        sourceIds: ["web"],
      });
      expect(candidate.steps[0]?.instruction.toLowerCase()).toContain("the app does not search, fetch, or call the tool");
      expectValidRouteSteps(candidate);
    }
  });

  it("uses Perplexity-style research help when current facts are requested without a manual source choice", () => {
    const modelsWithPerplexityFree = routeReadyModels.map((model) =>
      model.id === "user-research-tool"
        ? createEverydayToolModel({
            id: model.id,
            providerId: "perplexity",
            accountId: "basic",
            frequencyId: "weekly",
          })
        : model,
    );
    const task = buildTask({
      id: "task-implied-current-facts",
      title: "Research current public facts without setup expertise",
      knowledgeWorkType: "research",
      outputType: "answer",
      requiresCurrentFacts: true,
      requestedSourceIds: [],
    });

    const { hardGateResult, candidateResult } = generateForTask(task, modelsWithPerplexityFree);
    const lean = requireCandidate(candidateResult, "lean");

    expect(hardGateResult.allowedSourceIds).toEqual(["web"]);
    expect(lean.steps[0]).toMatchObject({
      kind: "research",
      modelId: "user-research-tool",
      workRole: "evidence-check",
      sourceIds: ["web"],
    });
    expect(lean.steps[0]?.label).toContain("Perplexity");
    expect(lean.steps[0]?.label).toContain("Perplexity Search");
    expect(lean.steps[0]?.label).not.toContain("Perplexity Pro Search");
  });

  it("uses Perplexity for evidence and keeps premium visible as a comparison benchmark", () => {
    const manualReviewModel = routeReadyModels.find((model) => model.id === "manual-human-review");
    if (!manualReviewModel) {
      throw new Error("Manual review model is required for this test.");
    }
    const models = [
      manualReviewModel,
      createEverydayToolModel({
        id: "chatgpt-go",
        providerId: "chatgpt",
        accountId: "go",
        frequencyId: "daily",
      }),
      createEverydayToolModel({
        id: "perplexity-free",
        providerId: "perplexity",
        accountId: "basic",
        frequencyId: "weekly",
      }),
    ] satisfies ModelInventoryItem[];
    const task = buildTask({
      id: "task-chatgpt-go-perplexity-free",
      title: "Plan a finance app with current facts",
      knowledgeWorkType: "planning",
      outputType: "plan",
      requiresCurrentFacts: true,
      requestedSourceIds: [],
    });

    const { candidateResult } = generateForTask(task, models);
    const balanced = requireCandidate(candidateResult, "balanced");

    expect(balanced.steps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "research", modelId: "perplexity-free", workRole: "scope-framing" }),
        expect.objectContaining({
          kind: "model",
          modelId: "chatgpt-go",
          workRole: "plan-synthesis",
          modeLabel: expect.stringContaining("highest GPT-6 Luna thinking level"),
        }),
        expect.objectContaining({
          kind: "model",
          modelId: "chatgpt-go",
          workRole: "build-slice",
          modeLabel: expect.stringContaining("GPT-6 Luna on Instant"),
        }),
      ]),
    );
    const deliverableIds = new Set(decomposeTask(task).deliverables.map((deliverable) => deliverable.id));
    const coveredDeliverableIds = new Set(balanced.steps.flatMap((step) => step.deliverableIds));
    expect([...deliverableIds].every((deliverableId) => coveredDeliverableIds.has(deliverableId))).toBe(true);
    const premium = requireCandidate(candidateResult, "premium");
    expect(premium.steps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "research", modelId: "perplexity-free", workRole: "scope-framing" }),
        expect.objectContaining({ kind: "model", modelId: "chatgpt-go", workRole: "plan-synthesis" }),
      ]),
    );
    expect(premium.summary).toContain("premium benchmark");
    expect(premium.warnings).toContain(
      "No premium-capacity helper is saved for this task, so the premium route is shown as a comparison benchmark using the strongest safe helper currently selected.",
    );
    expect(candidateResult.unavailable.map((candidate) => candidate.strategy)).not.toContain("premium");
  });

  it("uses the strongest available prompt-design pass before lighter build execution", () => {
    const manualReviewModel = routeReadyModels.find((model) => model.id === "manual-human-review");
    if (!manualReviewModel) {
      throw new Error("Manual review model is required for this test.");
    }
    const models = [
      manualReviewModel,
      createEverydayToolModel({
        id: "chatgpt-go",
        providerId: "chatgpt",
        accountId: "go",
        frequencyId: "daily",
      }),
      createEverydayToolModel({
        id: "chatgpt-pro",
        providerId: "chatgpt",
        accountId: "pro",
        frequencyId: "daily",
      }),
      createEverydayToolModel({
        id: "claude-build",
        providerId: "claude",
        accountId: "pro",
        frequencyId: "daily",
      }),
    ] satisfies ModelInventoryItem[];
    const task = buildTask({
      id: "task-master-prompt-hard-then-light",
      title: "Build the master prompt for a project tracker",
      description:
        "Build the master prompt for a project tracker app, then use it to create the first usable planning and implementation slice.",
      knowledgeWorkType: "planning",
      outputType: "plan",
      qualityBar: "high",
      requestedSourceIds: [],
    });

    const { candidateResult } = generateForTask(task, models);
    const balanced = requireCandidate(candidateResult, "balanced");

    expect(balanced.steps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          modelId: "chatgpt-pro",
          workRole: "prompt-design",
          modeLabel: expect.stringContaining("ChatGPT Extra High"),
        }),
        expect.objectContaining({
          modelId: "claude-build",
          workRole: "build-slice",
          modeLabel: expect.stringContaining("Claude"),
        }),
      ]),
    );
    expect(balanced.steps.find((step) => step.workRole === "prompt-design")?.instruction).toContain(
      "thinking-heavy prompt-design pass",
    );
  });

  it("uses Perplexity, strongest owned reasoning, Claude Code build execution, and lighter safe execution for a full paid stack", () => {
    const manualReviewModel = routeReadyModels.find((model) => model.id === "manual-human-review");
    if (!manualReviewModel) {
      throw new Error("Manual review model is required for this test.");
    }
    const models = [
      manualReviewModel,
      createEverydayToolModel({
        id: "chatgpt-pro",
        providerId: "chatgpt",
        accountId: "pro",
        frequencyId: "daily",
      }),
      createEverydayToolModel({
        id: "claude-max-build",
        providerId: "claude",
        accountId: "max-20x",
        frequencyId: "daily",
      }),
      createEverydayToolModel({
        id: "perplexity-pro",
        providerId: "perplexity",
        accountId: "pro",
        frequencyId: "daily",
      }),
    ] satisfies ModelInventoryItem[];
    const task = buildTask({
      id: "task-full-paid-build-stack",
      title: "Build a CRM dashboard with current model choices",
      description:
        "Plan and build a CRM dashboard that imports contacts, tracks pipeline trends, recommends next actions, checks current model choices, and creates the first usable code slice.",
      knowledgeWorkType: "coding",
      outputType: "code",
      qualityBar: "high",
      requiresCurrentFacts: true,
      requestedSourceIds: [],
    });

    const { candidateResult } = generateForTask(task, models);
    const balanced = requireCandidate(candidateResult, "balanced");

    expect(balanced.steps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          modelId: "perplexity-pro",
          workRole: "scope-framing",
          modeLabel: expect.stringContaining("Perplexity Pro Search"),
        }),
        expect.objectContaining({
          workRole: "plan-synthesis",
          modeLabel: expect.stringContaining("ChatGPT Extra High"),
        }),
        expect.objectContaining({
          modelId: "claude-max-build",
          workRole: "build-slice",
          modeLabel: expect.stringContaining("Claude Code via this Claude subscription"),
        }),
      ]),
    );
    expect(balanced.steps.find((step) => step.workRole === "build-slice")?.instruction).toContain(
      "Claude Code note: use the subscription's Claude Code surface",
    );
  });

  it("uses decomposed research intent to pull Perplexity into scope framing even without the current-facts checkbox", () => {
    const manualReviewModel = routeReadyModels.find((model) => model.id === "manual-human-review");
    if (!manualReviewModel) {
      throw new Error("Manual review model is required for this test.");
    }
    const models = [
      manualReviewModel,
      createEverydayToolModel({
        id: "chatgpt-plus",
        providerId: "chatgpt",
        accountId: "plus",
        frequencyId: "daily",
      }),
      createEverydayToolModel({
        id: "perplexity-free",
        providerId: "perplexity",
        accountId: "basic",
        frequencyId: "weekly",
      }),
    ] satisfies ModelInventoryItem[];
    const task = buildTask({
      id: "task-research-from-description",
      title: "Plan a launch note",
      description: "Research the latest public details, then draft a short launch note with source notes.",
      knowledgeWorkType: "planning",
      outputType: "brief",
      requiresCurrentFacts: false,
      requiresCitations: false,
      requestedSourceIds: [],
    });

    const { hardGateResult, candidateResult } = generateForTask(task, models);
    const balanced = requireCandidate(candidateResult, "balanced");

    expect(hardGateResult.allowedSourceIds).toContain("web");
    expect(balanced.steps[0]).toMatchObject({
      kind: "research",
      modelId: "perplexity-free",
      workRole: "scope-framing",
      modeLabel: expect.stringContaining("Perplexity Search"),
    });
  });

  it("routes SuperGrok build work through Grok 4.7 reasoning and coding instead of generic best-model labels", () => {
    const manualReviewModel = routeReadyModels.find((model) => model.id === "manual-human-review");
    if (!manualReviewModel) {
      throw new Error("Manual review model is required for this test.");
    }
    const models = [
      manualReviewModel,
      createEverydayToolModel({
        id: "supergrok-build",
        providerId: "grok",
        accountId: "supergrok",
        frequencyId: "daily",
      }),
    ] satisfies ModelInventoryItem[];
    const task = buildTask({
      id: "task-supergrok-build",
      title: "Build a small dashboard",
      description: "Create a prompt, then build the first usable dashboard slice.",
      knowledgeWorkType: "coding",
      outputType: "code",
      requestedSourceIds: ["web"],
    });

    const { candidateResult } = generateForTask(task, models);
    const balanced = requireCandidate(candidateResult, "balanced");

    expect(balanced.steps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          modelId: "supergrok-build",
          workRole: "prompt-design",
          modeLabel: expect.stringContaining("Grok 4.7 with higher reasoning"),
        }),
        expect.objectContaining({
          modelId: "supergrok-build",
          workRole: "build-slice",
          modeLabel: expect.stringContaining("Grok 4.7 for coding"),
        }),
      ]),
    );
    expect(balanced.steps.map((step) => step.modeLabel ?? "").join(" ")).not.toContain("best available");
  });

  it("gives broader non-coding tools provider-specific surfaces instead of best-available wording", () => {
    const task = buildTask({
      id: "task-broader-tool-surfaces",
      title: "Package a board update",
      outputType: "slide outline",
      requestedSourceIds: ["web"],
    });
    const modes = buildToolModeCatalog(
      [
        createEverydayToolModel({
          id: "canva-pro",
          providerId: "canva",
          accountId: "pro",
          frequencyId: "weekly",
        }),
        createEverydayToolModel({
          id: "poe-hub",
          providerId: "poe",
          accountId: "poe-660k",
          frequencyId: "weekly",
        }),
      ],
      task,
    );

    expect(modes.find((mode) => mode.modelId === "canva-pro")?.modeLabel).toContain("Canva Magic");
    expect(modes.find((mode) => mode.modelId === "poe-hub")?.modeLabel).toContain("underlying bot");
    expect(modes.map((mode) => mode.modeLabel).join(" ")).not.toContain("best available");
  });

  it("adds a premium artifact step for packaging-shaped outputs when the artifact tool is allowed", () => {
    const task = buildTask({
      id: "task-artifact-packaging",
      title: "Package the route as a prompt package",
      knowledgeWorkType: "packaging",
      outputType: "prompt package",
      requestedSourceIds: ["web"],
    });

    const { candidateResult } = generateForTask(task);
    const premium = requireCandidate(candidateResult, "premium");

    expect(premium.steps.map((step) => step.kind)).toEqual(["model", "artifact"]);
    expect(premium.steps.map((step) => step.workRole)).toEqual(["prompt-design", "artifact-package"]);
    expect(premium.steps[1]).toMatchObject({
      id: "route-task-artifact-packaging-premium-artifact-package",
      modelId: "user-artifact-tool",
      sourceIds: ["web"],
    });
    expect(premium.summary).toContain("A specialist packaging pass is included");
    expectValidRouteSteps(premium);
  });

  it("adds default final human approval steps for public-facing drafts", () => {
    const task = buildTask({
      id: "task-public-facing-draft",
      title: "Draft public launch copy",
      publicFacing: true,
      requestedSourceIds: ["web"],
    });

    const { hardGateResult, candidateResult } = generateForTask(task);

    expect(hardGateResult.requiresHumanApproval).toBe(true);

    for (const candidate of candidateResult.candidates) {
      const approvalStep = candidate.steps[candidate.steps.length - 1];
      expect(approvalStep).toMatchObject({
        id: `${candidate.id}-human-approval`,
        kind: defaultFinalApprovalRouteStep.kind,
        label: defaultFinalApprovalRouteStep.label,
        instruction: defaultFinalApprovalRouteStep.instruction,
        warnings: defaultFinalApprovalRouteStep.warnings,
      });
      expect(candidate.warnings).toContain(
        "Human approval is required before using public-facing, regulated, highly restricted, high-quality, or critical output.",
      );
      expectValidRouteSteps(candidate);
    }
  });

  it("falls back to a lean manual route and marks higher-resource strategies unavailable for highly restricted work", () => {
    const secureLocalSource = {
      id: "secure-local-source",
      label: "Secure local source",
      sourceType: "local files",
      permissionLevel: 4,
      sensitivityAllowed: ["highly restricted"],
      requiresCredentials: false,
      requiresExternalCall: false,
    } satisfies SourcePermission;
    const task = buildTask({
      id: "task-highly-restricted",
      title: "Review highly restricted material",
      sensitivityClass: "highly restricted",
      qualityBar: "critical",
      sourcePermissions: [secureLocalSource],
      requestedSourceIds: [secureLocalSource.id],
    });

    const { hardGateResult, candidateResult } = generateForTask(task);

    expect(hardGateResult.allowedModelIds).toEqual(["manual-human-review"]);
    expect(candidateResult.candidates.map((candidate) => candidate.strategy)).toEqual(["lean"]);
    expect(candidateResult.unavailable).toEqual([
      expect.objectContaining({
        strategy: "balanced",
        reasonCode: "no-safe-balanced-path",
      }),
      expect.objectContaining({
        strategy: "premium",
        reasonCode: "no-safe-premium-path",
      }),
    ]);

    const lean = requireCandidate(candidateResult, "lean");
    expect(lean.steps.map((step) => step.kind)).toEqual(["manual", "human review"]);
    expect(lean.steps.map((step) => step.workRole)).toEqual(["execution", undefined]);
    expect(lean.steps[0]).toMatchObject({
      modelId: "manual-human-review",
      sourceIds: ["secure-local-source"],
      requiredPermissionLevel: 4,
    });

    for (const candidate of candidateResult.candidates) {
      expectValidRouteSteps(candidate);
      for (const step of candidate.steps) {
        if (step.modelId) {
          expect(step.modelId).toBe("manual-human-review");
        }
      }
    }
  });
  it("prices a saved step with the same anchors the catalog gave that step's mode", () => {
    // One source of truth. These were computed separately once and had already drifted: the catalog
    // declared a Claude execution pass at Haiku prices while route pricing charged it at frontier
    // prices, a 5x gap on the same step, and Gemini's execution pass had the same defect.
    const models = [
      createEverydayToolModel({ id: "chatgpt-plus", providerId: "chatgpt", accountId: "plus", frequencyId: "daily" }),
      createEverydayToolModel({ id: "claude-max", providerId: "claude", accountId: "max-20x", frequencyId: "daily" }),
      createEverydayToolModel({ id: "gemini-pro", providerId: "gemini", accountId: "google-ai-pro", frequencyId: "weekly" }),
      createEverydayToolModel({ id: "perplexity-free", providerId: "perplexity", accountId: "basic", frequencyId: "weekly" }),
      createEverydayToolModel({ id: "grok-super", providerId: "grok", accountId: "supergrok", frequencyId: "weekly" }),
    ] satisfies ModelInventoryItem[];
    const task = buildTask({ id: "task-anchor-agreement", knowledgeWorkType: "coding", outputType: "code" });
    const modes = buildToolModeCatalog(models, task);
    const modelById = new Map(models.map((model) => [model.id, model]));

    expect(modes.length).toBeGreaterThan(10);

    for (const mode of modes) {
      const model = modelById.get(mode.modelId);
      if (!model) {
        throw new Error(`Mode ${mode.id} names a model that is not in the inventory.`);
      }

      const anchors = modeEstimateAnchorsForRouteStep({ modeId: mode.id, modelId: mode.modelId }, model);

      expect(anchors.pricingAnchorId).toBe(mode.pricingAnchorId);
      expect(anchors.energyAnchorId).toBe(mode.energyAnchorId);
      expect(anchors.energyProfile).toBe(mode.energyProfile);
    }
  });

  it("keeps a per-token price on a free tier because free compute is not free to run", () => {
    const models = [
      createEverydayToolModel({ id: "perplexity-free", providerId: "perplexity", accountId: "basic", frequencyId: "weekly" }),
    ] satisfies ModelInventoryItem[];
    const task = buildTask({ id: "task-free-tier-anchor" });
    const modes = buildToolModeCatalog(models, task);

    expect(modes.length).toBeGreaterThan(0);
    for (const mode of modes) {
      expect(mode.zeroMarginalCost).toBe(true);
      // The plan adds nothing to the bill, but the compute still has a list price, and showing it
      // is the whole point of the per-token figure.
      expect(mode.pricingAnchorId).not.toBeNull();
    }
  });

  it("keeps free-account price separate from fast-versus-thinking resource weight", () => {
    const task = buildTask({
      id: "task-free-mode-weight",
      knowledgeWorkType: "planning",
      outputType: "plan",
    });
    const modes = buildToolModeCatalog(
      [
        createEverydayToolModel({
          id: "chatgpt-free",
          providerId: "chatgpt",
          accountId: "basic",
          frequencyId: "weekly",
        }),
      ],
      task,
    );
    const thinking = modes.find((mode) => mode.id === "chatgpt-free:prompt-reasoning");
    const fast = modes.find((mode) => mode.id === "chatgpt-free:execution-fast");

    if (!thinking || !fast) {
      throw new Error("Expected both ChatGPT Thinking and Fast modes.");
    }

    expect(thinking).toMatchObject({ zeroMarginalCost: true, resourceProfile: "standard" });
    expect(fast).toMatchObject({ zeroMarginalCost: true, resourceProfile: "free" });
    expect(toolModeCapabilityForRole(thinking.capabilityScores, "execution", task)).toBeGreaterThan(
      toolModeCapabilityForRole(fast.capabilityScores, "execution", task),
    );
  });

  /**
   * The setup screen asks how often you use each tool and now says plainly that the answer does not
   * change any recommendation. This is the assertion behind that promise: flip every tool from its
   * least-used setting to its most-used one and the routing decisions must come out identical.
   *
   * Familiarity is not evidence that a tool suits the task, so "the one you already use most" must
   * never win a route on that basis alone.
   */
  it("routes identically no matter how often the user says they use each tool", () => {
    function inventoryAtFrequency(frequencyId: "rarely" | "hourly"): ModelInventoryItem[] {
      return [
        createEverydayToolModel({ id: "user-free-small-model", providerId: "gemini", accountId: "basic", frequencyId }),
        createEverydayToolModel({ id: "user-mid-synthesis-model", providerId: "chatgpt", accountId: "plus", frequencyId }),
        createEverydayToolModel({ id: "user-research-model", providerId: "perplexity", accountId: "pro", frequencyId }),
      ];
    }

    const task = buildTask({ id: "task-frequency-neutrality" });
    const rarelyUsed = generateForTask(task, inventoryAtFrequency("rarely")).candidateResult;
    const constantlyUsed = generateForTask(task, inventoryAtFrequency("hourly")).candidateResult;

    // Labels legitimately echo the user's own answer ("ChatGPT: Plus - Daily"), so compare the
    // decisions rather than the display strings.
    function decisionsOf(result: RouteCandidateGenerationResult) {
      return {
        candidates: result.candidates.map((candidate) => ({
          strategy: candidate.strategy,
          estimatedCostLevel: candidate.estimatedCostLevel,
          estimatedEffortLevel: candidate.estimatedEffortLevel,
          warnings: candidate.warnings,
          steps: candidate.steps.map((step) => ({
            kind: step.kind,
            modelId: step.modelId,
            modeId: step.modeId,
            requiredPermissionLevel: step.requiredPermissionLevel,
          })),
        })),
        unavailable: result.unavailable.map((candidate) => candidate.strategy),
      };
    }

    // Guard against a vacuous pass: there has to be real routing to compare.
    expect(rarelyUsed.candidates.length).toBeGreaterThan(0);
    expect(rarelyUsed.candidates.some((candidate) => candidate.steps.length > 0)).toBe(true);

    expect(decisionsOf(rarelyUsed)).toEqual(decisionsOf(constantlyUsed));
  });
});
