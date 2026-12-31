import { promptPackageSchema } from "../schemas";
import { promptPartsList } from "./promptParts";
import type { PromptPackage, PromptStep, RouteOption, RouteStep, SourcePermission, TaskIntake, WorkRole } from "../types";
import type { HardGateResult } from "../routing/hardGates";
import {
  decomposeTask,
  requestedDeliverableSummary,
  taskHasBuildIntent,
  taskHasModelSelectionIntent,
} from "../routing/taskDecomposition";

type GeneratePromptPackageInput = {
  task: TaskIntake;
  selectedRoute: RouteOption;
  hardGateResult: HardGateResult;
  promptPackageId?: string;
};

type PromptPackageContext = {
  sourceById: Map<string, SourcePermission>;
  allowedSourceIds: Set<string>;
  allowedModelIds: Set<string>;
  routeWarnings: string[];
  safeRouteSourceIds: string[];
};

const manualUseBoundary =
  "Use this prompt package as manual guidance only. The app does not send these prompts to the recommended tools, connect accounts, approve output, or record outside-tool results.";

const sourceBoundary =
  "Use only the source IDs listed for this step. Do not use blocked, no-access, undeclared, or sensitivity-disallowed sources.";

export function generatePromptPackage({
  task,
  selectedRoute,
  hardGateResult,
  promptPackageId,
}: GeneratePromptPackageInput): PromptPackage {
  const context = buildPromptPackageContext(task, selectedRoute, hardGateResult);
  const routePromptSteps = selectedRoute.steps.map((routeStep, index) =>
    buildPromptStep({
      task,
      selectedRoute,
      routeStep,
      routeStepIndex: index,
      routeStepCount: selectedRoute.steps.length,
      context,
    }),
  );
  const steps =
    hardGateResult.requiresHumanApproval && !routeHasHumanApprovalStep(selectedRoute)
      ? [...routePromptSteps, buildAddedHumanApprovalStep(task, selectedRoute, context)]
      : routePromptSteps;

  const promptPackage: PromptPackage = {
    id: promptPackageId ?? defaultPromptPackageId(task.id, selectedRoute.strategy),
    taskId: task.id,
    title: `Prompt package: ${task.title}`,
    steps,
  };

  return promptPackageSchema.parse(promptPackage);
}

function buildPromptPackageContext(
  task: TaskIntake,
  selectedRoute: RouteOption,
  hardGateResult: HardGateResult,
): PromptPackageContext {
  const sourceById = new Map(task.sourcePermissions.map((source) => [source.id, source]));
  const allowedSourceIds = new Set(hardGateResult.allowedSourceIds);
  const safeRouteSourceIds = safeSourceIdsForRoute(selectedRoute, sourceById, allowedSourceIds);

  return {
    sourceById,
    allowedSourceIds,
    allowedModelIds: new Set(hardGateResult.allowedModelIds),
    routeWarnings: uniqueMessages([
      ...hardGateResult.warnings.map((warning) => warning.message),
      ...selectedRoute.warnings,
    ]),
    safeRouteSourceIds,
  };
}

function buildPromptStep(input: {
  task: TaskIntake;
  selectedRoute: RouteOption;
  routeStep: RouteStep;
  routeStepIndex: number;
  routeStepCount: number;
  context: PromptPackageContext;
}): PromptStep {
  const { task, selectedRoute, routeStep, routeStepIndex, routeStepCount, context } = input;
  const safeSourceIds =
    routeStep.kind === "human review"
      ? context.safeRouteSourceIds
      : safeSourceIdsForStep(routeStep, context.sourceById, context.allowedSourceIds);
  const hasSeparatePromptDesign = selectedRoute.steps.some((step) => step.workRole === "prompt-design");
  const expectedOutput = expectedOutputForStep(task, routeStep, hasSeparatePromptDesign);
  const inputRefs = buildInputRefs({ task, selectedRoute, routeStep, safeSourceIds });

  return {
    id: `prompt-step-${selectedRoute.id}-${routeStep.id}`,
    title: promptStepTitle(
      routeStep,
      routeStepIndex,
      hasSeparatePromptDesign,
    ),
    instruction: buildPromptInstruction({
      task,
      selectedRoute,
      routeStep,
      routeStepIndex,
      routeStepCount,
      safeSourceIds,
      expectedOutput,
      context,
    }),
    inputRefs,
    expectedOutput,
    requiresHumanApproval: routeStep.kind === "human review",
  };
}

function buildPromptInstruction(input: {
  task: TaskIntake;
  selectedRoute: RouteOption;
  routeStep: RouteStep;
  routeStepIndex: number;
  routeStepCount: number;
  safeSourceIds: string[];
  expectedOutput: string;
  context: PromptPackageContext;
}) {
  const { task, selectedRoute, routeStep, routeStepIndex, routeStepCount, safeSourceIds, expectedOutput, context } = input;
  const sourceRefs = formatSourceRefs(safeSourceIds, context.sourceById);
  const stepPosition = `Route step ${routeStepIndex + 1} of ${routeStepCount}: ${routeStep.label}.`;
  const decomposition = decomposeTask(task);
  const routeDeliverables = routeStep.deliverableIds.length
    ? decomposition.deliverables.filter((deliverable) => routeStep.deliverableIds.includes(deliverable.id))
    : decomposition.deliverables;
  const hasSeparatePromptDesign = selectedRoute.steps.some((step) => step.workRole === "prompt-design");
  const deliverableText = routeDeliverables.length
    ? routeDeliverables.map((deliverable) => deliverable.label).join(", ")
    : requestedDeliverableSummary(task);
  const lines = [
    manualUseBoundary,
    stepPosition,
    `Recommended route: ${selectedRoute.label} (${selectedRoute.strategy}); score ${selectedRoute.score}.`,
    ...stageHandoffLines(routeStep, hasSeparatePromptDesign),
    routeStep.workRole ? `Work role: ${routeStep.workRole}.` : "",
    routeStep.modeLabel ? `Recommended mode: ${routeStep.modeLabel}.` : "",
    routeStep.selectionReasons.length ? `Why this helper/mode: ${routeStep.selectionReasons.join(" ")}` : "",
    `Deliverables this step must cover: ${deliverableText}.`,
    `Task: ${task.title}.`,
    `Task description: ${task.description}`,
    `Work type: ${task.knowledgeWorkType}. Output type: ${task.outputType}. Quality bar: ${task.qualityBar}. Sensitivity: ${task.sensitivityClass}.`,
    toolUseReminder(routeStep, context.allowedModelIds),
    sourceUseReminder(routeStep, safeSourceIds, sourceRefs),
    // With no approved sources the reminder above already states the limit; repeating the
    // boundary here produced two sentences about a list that was empty.
    safeSourceIds.length ? sourceBoundary : "",
    ...factAndCitationReminders(task),
    warningReminder(context.routeWarnings),
    promptTextForStep({ task, routeStep, sourceRefs, expectedOutput, hasSeparatePromptDesign }),
  ];

  return lines.filter((line): line is string => typeof line === "string" && line.length > 0).join("\n\n");
}

function stageHandoffLines(routeStep: RouteStep, hasSeparatePromptDesign: boolean): string[] {
  return [
    `Handoff stage: ${stageLabelForRouteStep(routeStep, hasSeparatePromptDesign)}.`,
    `Recommended help: ${recommendedHelpForRouteStep(routeStep)}.`,
    `Review checks: ${reviewChecksForPromptHandoff(routeStep, hasSeparatePromptDesign).join(" ")}`,
    `Upgrade trigger: ${upgradeTriggerForPromptHandoff(routeStep, hasSeparatePromptDesign)}.`,
  ];
}

function stageLabelForRouteStep(routeStep: RouteStep, hasSeparatePromptDesign: boolean): string {
  if (routeStep.workRole) {
    const stageByWorkRole: Record<WorkRole, string> = {
      "scope-framing": "Frame",
      "evidence-check": "Gather",
      "plan-synthesis": "Create",
      "prompt-design": "Create",
      execution: hasSeparatePromptDesign ? "Package" : "Do",
      "build-slice": "Package",
      "artifact-package": "Package",
      "quality-review": "Review",
      "next-action": "Act",
    };

    return stageByWorkRole[routeStep.workRole];
  }

  const stageByKind: Record<RouteStep["kind"], string> = {
    research: "Gather",
    model: "Create",
    artifact: "Package",
    "human review": "Review",
    manual: "Create",
  };

  return stageByKind[routeStep.kind];
}

function recommendedHelpForRouteStep(routeStep: RouteStep): string {
  return routeStep.modeLabel ? `${routeStep.label} mode '${routeStep.modeLabel}'` : routeStep.label;
}

/**
 * The name a person can act on. Route steps carry an inventory slot ID as well, but that
 * ID means nothing outside this app and must never reach text the user pastes into a tool.
 */
function toolLabelForRouteStep(routeStep: RouteStep): string {
  return routeStep.modeLabel ?? routeStep.label;
}

function reviewChecksForPromptHandoff(routeStep: RouteStep, hasSeparatePromptDesign: boolean): string[] {
  if (routeStep.workRole) {
    const checksByWorkRole: Record<WorkRole, string[]> = {
      "scope-framing": [
        "The draft scope includes outcome, boundaries, assumptions, missing decisions, and a usable working brief.",
        "Only genuinely blocking questions are handed back to the user.",
      ],
      "evidence-check": [
        "Current facts, source notes, model availability, and privacy assumptions are dated or marked uncertain.",
        "No unapproved source is required for the next stage.",
      ],
      "plan-synthesis": [
        "The result is the actual ordered plan, not prompt advice.",
        "Dependencies, owners, decisions, risks, measures, review points, acceptance checks, and first action are explicit.",
      ],
      "prompt-design": [
        "The master prompt covers the requested deliverables, execution mode, privacy limits, acceptance checks, and upgrade trigger.",
      ],
      execution: [
        hasSeparatePromptDesign
          ? "The output follows the approved master prompt and is ready for review, not another layer of prompt advice."
          : "The output is the requested result itself, not prompt-writing advice or a restatement of the route.",
      ],
      "build-slice": ["The first usable slice is small enough to review before adding features."],
      "artifact-package": ["Warnings, checks, impact notes, and next action remain visible in the package."],
      "quality-review": ["Every requested deliverable is present or explicitly marked missing, and privacy limits are still respected."],
      "next-action": ["The next action is small, visible, and tied to a measure."],
    };

    return checksByWorkRole[routeStep.workRole];
  }

  if (routeStep.kind === "human review") {
    return ["A human has decided whether to approve, revise, stop, or reroute before outside use."];
  }

  return ["The step output matches the task, allowed sources, privacy limits, and route warnings."];
}

function upgradeTriggerForPromptHandoff(routeStep: RouteStep, hasSeparatePromptDesign: boolean): string {
  switch (routeStep.workRole) {
    case "scope-framing":
      return "Upgrade scope framing only if important boundaries, assumptions, or blocking decisions remain unresolved";
    case "evidence-check":
      return "Upgrade research only if current facts, citations, or model/privacy details are too thin";
    case "plan-synthesis":
      return "Upgrade plan synthesis only if one focused retry still misses dependencies, decisions, risks, measures, or acceptance checks";
    case "prompt-design":
      return "Upgrade prompt design only if the master prompt misses deliverables, checks, privacy, or the execution model choice";
    case "execution":
    case "build-slice":
      return hasSeparatePromptDesign
        ? "Upgrade execution only if the lighter mode ignores the master prompt or fails review after one focused retry"
        : "Upgrade execution only if the direct result misses requested deliverables or fails review after one focused retry";
    case "artifact-package":
      return "Use stronger packaging help only if warnings, checks, or next action become unclear";
    case "quality-review":
      return "Use stronger review if mistakes would be expensive, public, sensitive, or hard to reverse";
    case "next-action":
      return "Reuse the lighter route when the checks pass; reroute when the next action is still unclear";
    default:
      return routeStep.kind === "human review"
        ? "Stop or reroute if the human review cannot approve the result safely"
        : "Use stronger help only when the step cannot pass its review checks";
  }
}

function promptTextForStep(input: {
  task: TaskIntake;
  routeStep: RouteStep;
  sourceRefs: string;
  expectedOutput: string;
  hasSeparatePromptDesign: boolean;
}) {
  const { task, routeStep, sourceRefs, expectedOutput, hasSeparatePromptDesign } = input;

  if (routeStep.kind === "human review") {
    return [
      "Human review checklist:",
      `- Confirm the output answers "${task.title}" and matches the requested ${task.outputType}.`,
      `- Confirm source use stayed within: ${sourceRefs}.`,
      "- Confirm route warnings and sensitivity reminders were addressed before any outside use.",
      "- Decide whether to approve, revise, stop, or reroute outside the app.",
    ].join("\n");
  }

  if (routeStep.workRole) {
    return promptTextForWorkRole({ task, routeStep, sourceRefs, expectedOutput, hasSeparatePromptDesign });
  }

  return [
    "Prompt to paste manually into the chosen tool:",
    `Please help with this ${task.knowledgeWorkType} task.`,
    `Task title: ${task.title}`,
    `Task description: ${task.description}`,
    `Requested output type: ${task.outputType}`,
    `Quality bar: ${task.qualityBar}`,
    `Sensitivity class: ${task.sensitivityClass}`,
    `Use only these source IDs for this step: ${sourceRefs}.`,
    ...factAndCitationPromptLines(task),
    "First build a master prompt before creating the final output:",
    "- Restate the goal and the finished deliverable.",
    `- Explicitly carry forward these requested pieces: ${requestedDeliverableSummary(task)}.`,
    `- Cover the relevant parts (${promptPartsList}). Give review checks and stop conditions separately.`,
    "- Include the minimum helper/model needed for execution and the trigger for upgrading to stronger help.",
    "Then use that master prompt to create the first usable result:",
    taskHasBuildIntent(task)
      ? "- For build-shaped work, produce the first usable slice, data flow, acceptance checks, and deferred features."
      : "",
    taskHasModelSelectionIntent(task)
      ? "- Name the specific execution model or mode to start with, plus the upgrade trigger."
      : "",
    "- Identify the main assumptions, missing information, and review risks.",
    "- Say whether a lighter, everyday, or premium helper is enough for this task.",
    "Create a novice-friendly project plan:",
    "- Use four sections only: Plan, Do, Check, Act.",
    "- For each section, name what I should do, what helper/model/mode to use, and what good enough looks like.",
    "- Include a short impact note: where this route uses less tool capacity, where it costs more of my own time, and when I should upgrade.",
    "- End with the first action I should take next.",
    `Expected output: ${expectedOutput}`,
  ].filter((line) => line.length > 0).join("\n");
}

function promptTextForWorkRole(input: {
  task: TaskIntake;
  routeStep: RouteStep;
  sourceRefs: string;
  expectedOutput: string;
  hasSeparatePromptDesign: boolean;
}) {
  const { task, routeStep, sourceRefs, expectedOutput, hasSeparatePromptDesign } = input;
  const deliverableText = requestedDeliverableSummary(task);
  const reviewLines = [
    "- Check that every requested deliverable is present or explicitly marked missing.",
    "- Check privacy, allowed sources, current-facts needs, acceptance checks, and upgrade trigger.",
  ];

  switch (routeStep.workRole) {
    case "scope-framing":
      return [
        "Scope-framing instruction:",
        `Task title: ${task.title}`,
        `Rough request: ${task.description}`,
        `The finished output must cover: ${deliverableText}.`,
        `Use only these source IDs: ${sourceRefs}.`,
        "Draft the outcome, audience, scope boundaries, exclusions, assumptions, missing decisions, dependencies, risks, measures, acceptance checks, and first action.",
        "Make reasonable assumptions explicit. Ask only about unknowns that genuinely block useful work.",
        "Finish with a copy-ready working brief that the reasoning model can execute without making the user rebuild the scope.",
        `Expected output: ${expectedOutput}`,
      ].join("\n");
    case "evidence-check":
      return [
        "Evidence-check instruction:",
        `Use only these source IDs: ${sourceRefs}.`,
        "Collect current facts, citation notes, model availability, privacy notes, and any uncertainties before prompt design.",
        "Do not draft the final result yet.",
        `Expected output: ${expectedOutput}`,
      ].join("\n");
    case "plan-synthesis":
      return [
        "Plan-synthesis instruction:",
        `Task title: ${task.title}`,
        `Task description: ${task.description}`,
        `Use the approved scope and evidence to produce the actual ${task.outputType}.`,
        `The plan must cover: ${deliverableText}.`,
        "Order the work by real dependencies, not generic headings.",
        "For each phase or step, name the output, owner, inputs, decision point, risks, completion check, and what must be true before the next step.",
        "Keep assumptions and unresolved blockers visible; do not ask the user to rebuild the scope.",
        "End with measures, review points, acceptance checks, and the first action.",
        ...reviewLines,
        `Expected output: ${expectedOutput}`,
      ].join("\n");
    case "prompt-design":
      return [
        "Prompt to paste manually into the prompt-design helper:",
        `Create a master prompt for this ${task.knowledgeWorkType} task.`,
        `Task title: ${task.title}`,
        `Task description: ${task.description}`,
        `Requested output type: ${task.outputType}`,
        `Carry forward every requested piece: ${deliverableText}.`,
        `Use only these source IDs in the later execution pass: ${sourceRefs}.`,
        "The master prompt must use four sections only: Plan, Do, Check, Act.",
        `Within them, cover the relevant prompt parts (${promptPartsList}).`,
        "The master prompt must name the specific execution model or mode, privacy limits, acceptance checks, first usable slice, deferred work, savings note, and upgrade trigger.",
        "Return the master prompt only, plus a short note explaining why the chosen execution mode is adequate.",
        `Expected output: ${expectedOutput}`,
      ].join("\n");
    case "execution":
      if (!hasSeparatePromptDesign) {
        return [
          "Direct-work instruction:",
          `Produce the requested ${task.outputType} itself. Do not return a master prompt, prompt-writing advice, or a restatement of which tools to use.`,
          `Task title: ${task.title}`,
          `Task description: ${task.description}`,
          `The result must cover: ${deliverableText}.`,
          `Use only these source IDs: ${sourceRefs}.`,
          ...(task.outputType === "plan" || task.knowledgeWorkType === "planning"
            ? [
                "Build an actual working plan:",
                "- Start with the outcome, starting state, constraints, and decisions that must be made.",
                "- Order phases or numbered steps by real dependencies.",
                "- For each phase, name its concrete output, required inputs, owner or first action, decision point, and exit condition.",
                "- Separate assumptions, missing information, blockers, and risks; use conditional branches instead of inventing facts.",
                "- End with success measures, review points, and the first action that can start now.",
              ]
            : [
                "- Make the first pass usable rather than describing how to create it.",
                "- Mark assumptions and missing information instead of inventing facts.",
              ]),
          ...reviewLines,
          `Expected output: ${expectedOutput}`,
        ].join("\n");
      }

      return [
        "Execution instruction:",
        "Paste the approved master prompt into this lighter execution helper.",
        "Produce the requested output, not another layer of prompt advice.",
        `The result must cover: ${deliverableText}.`,
        ...reviewLines,
        `Expected output: ${expectedOutput}`,
      ].join("\n");
    case "build-slice":
      return [
        "Build-slice execution instruction:",
        hasSeparatePromptDesign
          ? "Paste the approved master prompt into this build helper or mode."
          : "Use the original task and direct working brief in this build helper or mode; no separate master-prompt pass is required.",
        "Produce the first usable build slice before adding polish or extra features.",
        "Include data flow, screens or files, tests, acceptance checks, deferred features, and the smallest next implementation action.",
        `The result must cover: ${deliverableText}.`,
        ...reviewLines,
        `Expected output: ${expectedOutput}`,
      ].join("\n");
    case "artifact-package":
      return [
        "Packaging instruction:",
        "Package the reviewed result into the requested saved or copy-ready format.",
        "Keep inputs, warnings, checks, impact notes, and next action visible.",
        `Expected output: ${expectedOutput}`,
      ].join("\n");
    case "quality-review":
      return [
        "Quality review instruction:",
        ...reviewLines,
        "Decide whether to approve, revise, stop, or reroute before relying on the result.",
        `Expected output: ${expectedOutput}`,
      ].join("\n");
    case "next-action":
      return [
        "Next-action instruction:",
        "Turn the approved plan into a short execution handoff without changing its scope or redoing its reasoning.",
        "Name the first action, owner, required inputs, completion check, and next review point.",
        `Expected output: ${expectedOutput}`,
      ].join("\n");
  }
}

function buildAddedHumanApprovalStep(
  task: TaskIntake,
  selectedRoute: RouteOption,
  context: PromptPackageContext,
): PromptStep {
  const expectedOutput =
    "A human decision to approve, revise, stop, or reroute before any public, regulated, highly restricted, critical, or high-quality use outside the app.";
  const sourceRefs = formatSourceRefs(context.safeRouteSourceIds, context.sourceById);

  return {
    id: `prompt-step-${selectedRoute.id}-added-human-approval`,
    title: "Approve Before Use",
    instruction: [
      manualUseBoundary,
      "Hard gates require human approval for this task, but the selected route did not include a human review route step.",
      `Task: ${task.title}.`,
      `Review that source use stayed within: ${sourceRefs}.`,
      warningReminder(context.routeWarnings),
      "Human review checklist:",
      "- Review the generated or manually prepared output outside the app.",
      "- Confirm the sensitivity class, source-use limits, current-facts needs, citation needs, and route warnings.",
      "- Decide whether to approve, revise, stop, or reroute before any outside use.",
    ].join("\n\n"),
    inputRefs: uniqueIds([task.id, selectedRoute.id, ...context.safeRouteSourceIds]),
    expectedOutput,
    requiresHumanApproval: true,
  };
}

function toolUseReminder(routeStep: RouteStep, allowedModelIds: Set<string>) {
  if (routeStep.kind === "human review") {
    return "Tool/model use: use a human reviewer. Do not treat this app as approval authority.";
  }

  if (routeStep.modelId && allowedModelIds.has(routeStep.modelId)) {
    // Mode labels are full phrases, so the name goes last and the sentence still reads.
    return `Tool/model use: do this step yourself, outside the app, using ${toolLabelForRouteStep(routeStep)}.`;
  }

  if (routeStep.modelId) {
    return "Tool/model use: the tool this step picked is not allowed by the current privacy and permission limits, so do not use it until the route is corrected.";
  }

  return "Tool/model use: complete this as a manual route step outside the app.";
}

function sourceUseReminder(routeStep: RouteStep, safeSourceIds: string[], sourceRefs: string) {
  if (routeStep.kind === "human review") {
    return safeSourceIds.length === 0
      ? "Source-use reminder: review that no source IDs were used by this route before outside use."
      : `Source-use reminder: review that earlier route work used only these allowed source IDs: ${sourceRefs}.`;
  }

  return safeSourceIds.length === 0
    ? "Source-use reminder: no outside sources are approved for this step. Work only from the task description and anything you paste in yourself. Do not pull in blocked, no-access, or undeclared sources."
    : `Source-use reminder: Use only these allowed source IDs for this step: ${sourceRefs}.`;
}

function expectedOutputForStep(
  task: TaskIntake,
  routeStep: RouteStep,
  hasSeparatePromptDesign: boolean,
) {
  if (routeStep.workRole) {
    switch (routeStep.workRole) {
      case "scope-framing":
        return `An execution-ready scope for "${task.title}" with outcome, boundaries, assumptions, blocking questions, dependencies, risks, measures, acceptance checks, and a copy-ready working brief.`;
      case "evidence-check":
        return `Evidence notes for "${task.title}" with current facts, source notes, model/privacy assumptions, and uncertainty.`;
      case "plan-synthesis":
        return `The actual ordered ${task.outputType} for "${task.title}" with dependencies, owners, decisions, risks, measures, review points, acceptance checks, and first action.`;
      case "prompt-design":
        return `A master prompt for "${task.title}" that covers ${requestedDeliverableSummary(task)}, names the execution mode, and includes checks and upgrade triggers.`;
      case "execution":
        return hasSeparatePromptDesign
          ? `The first usable ${task.outputType} for "${task.title}" produced from the approved master prompt.`
          : `The requested ${task.outputType} for "${task.title}" itself, with dependencies, decisions, missing inputs, risks, measures, review points, and first action made explicit where relevant.`;
      case "build-slice":
        return `A first usable build-plan slice for "${task.title}" with data flow, screens or files, tests, acceptance checks, deferred work, and next action.`;
      case "artifact-package":
        return `A packaged ${task.outputType} for "${task.title}" with route warnings, checks, impact notes, and next action visible.`;
      case "quality-review":
        return `A review decision for "${task.title}" with required fixes, missing deliverables, privacy issues, and reroute or upgrade notes.`;
      case "next-action":
        return `A short execution handoff for "${task.title}" with the first action, owner, inputs, completion check, and next review point.`;
    }
  }

  switch (routeStep.kind) {
    case "research":
      return task.requiresCitations
        ? `A concise research note for "${task.title}" with current facts, source citations, and unresolved uncertainty.`
        : `A concise research note for "${task.title}" with current facts and unresolved uncertainty.`;
    case "artifact":
      return `A packaged ${task.outputType} for "${task.title}" with a clear plan, review checks, and impact or upgrade notes.`;
    case "human review":
      return `A human approval decision for "${task.title}" with any required revisions or stop/reroute notes.`;
    case "manual":
      return `A manually prepared ${task.outputType} for "${task.title}" with task evaluation, ordered steps, review checks, and an impact note.`;
    case "model":
      return `A master prompt plus a ${task.outputType} for "${task.title}" that covers ${requestedDeliverableSummary(task)}, gives a novice-friendly plan, respects source limits, and recommends where to save or upgrade.`;
  }
}

function promptStepTitle(routeStep: RouteStep, routeStepIndex: number, hasSeparatePromptDesign: boolean) {
  if (routeStep.workRole) {
    const actionByRole: Record<NonNullable<RouteStep["workRole"]>, string> = {
      "scope-framing": "Frame Scope",
      "evidence-check": "Check Evidence",
      "plan-synthesis": "Synthesize Plan",
      "prompt-design": "Build Master Prompt",
      execution: hasSeparatePromptDesign ? "Run Finished Prompt" : "Produce Requested Output",
      "build-slice": "Execute Build Slice",
      "artifact-package": "Package Output",
      "quality-review": "Review Quality",
      "next-action": "Choose Next Action",
    };

    return `Step ${routeStepIndex + 1}: ${actionByRole[routeStep.workRole]}`;
  }

  const actionByKind: Record<RouteStep["kind"], string> = {
    research: "Check Research",
    model: "Build Master Prompt Then Execute",
    artifact: "Package Output",
    "human review": "Approve Before Use",
    manual: "Prepare Manually",
  };

  return `Step ${routeStepIndex + 1}: ${actionByKind[routeStep.kind]}`;
}

function factAndCitationReminders(task: TaskIntake) {
  const reminders: string[] = [];

  if (task.requiresCurrentFacts) {
    reminders.push(
      "Current-facts reminder: verify current facts manually in the chosen tool or by user review; this app does not search, fetch, or update facts.",
    );
  }

  if (task.requiresCitations) {
    reminders.push("Citation reminder: Include citations for external claims and review citation quality before outside use.");
  }

  return reminders;
}

function factAndCitationPromptLines(task: TaskIntake) {
  const promptLines: string[] = [];

  if (task.requiresCurrentFacts) {
    promptLines.push("Verify any current facts before relying on them.");
  }

  if (task.requiresCitations) {
    promptLines.push("Include citations for external claims and clearly mark anything that cannot be cited.");
  }

  return promptLines;
}

function warningReminder(routeWarnings: string[]) {
  return routeWarnings.length === 0
    ? "Route warnings: none."
    : `Route warnings to keep visible: ${routeWarnings.join(" | ")}`;
}

function buildInputRefs(input: {
  task: TaskIntake;
  selectedRoute: RouteOption;
  routeStep: RouteStep;
  safeSourceIds: string[];
}) {
  const { task, selectedRoute, routeStep, safeSourceIds } = input;

  // The tool is not an input to the step. Listing it here put raw inventory slot IDs into
  // copied prompt text; the step already names the tool in words.
  return uniqueIds([task.id, selectedRoute.id, routeStep.id, ...safeSourceIds]);
}

function safeSourceIdsForRoute(
  selectedRoute: RouteOption,
  sourceById: Map<string, SourcePermission>,
  allowedSourceIds: Set<string>,
) {
  return uniqueIds(
    selectedRoute.steps.flatMap((routeStep) => safeSourceIdsForStep(routeStep, sourceById, allowedSourceIds)),
  );
}

function safeSourceIdsForStep(
  routeStep: RouteStep,
  sourceById: Map<string, SourcePermission>,
  allowedSourceIds: Set<string>,
) {
  return uniqueIds(routeStep.sourceIds.filter((sourceId) => sourceById.has(sourceId) && allowedSourceIds.has(sourceId)));
}

function formatSourceRefs(sourceIds: string[], sourceById: Map<string, SourcePermission>) {
  if (sourceIds.length === 0) {
    return "none";
  }

  return sourceIds
    .map((sourceId) => {
      const source = sourceById.get(sourceId);
      return source ? `${sourceId} (${source.label})` : sourceId;
    })
    .join(", ");
}

function routeHasHumanApprovalStep(selectedRoute: RouteOption) {
  return selectedRoute.steps.some((routeStep) => routeStep.kind === "human review");
}

function defaultPromptPackageId(taskId: string, strategy: RouteOption["strategy"]) {
  return `prompt-package-${taskId}-${strategy}`;
}

function uniqueMessages(messages: string[]) {
  return [...new Set(messages.filter((message) => message.trim().length > 0))];
}

function uniqueIds(ids: string[]) {
  return [...new Set(ids.filter((id) => id.trim().length > 0))];
}
