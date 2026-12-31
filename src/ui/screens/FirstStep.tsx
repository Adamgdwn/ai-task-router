import { useState } from "react";
import { formatUsd } from "../../domain/format";
import { promptParts, promptPartsList } from "../../domain/prompting/promptParts";
import { analyzeTaskReasoning } from "../../domain/routing/taskReasoning";
import type { RouteOption, WorkRole } from "../../domain/types";
import type { GeneratedRouteResult, TaskRoutingController } from "../state/useTaskRouting";
import type { SetupConfigurationController } from "../state/useSetupConfiguration";
import { Icon } from "../Icon";

const instructions: Record<WorkRole, string> = {
  "scope-framing": "First, turn this request into a short brief with the goal, constraints, assumptions and open questions. Flag anything that must be decided before starting.",
  "plan-synthesis": "Create a practical plan with steps, dependencies, owners, risks and the first action.",
  "execution": "Produce the requested output directly. Keep the wording clear for the intended reader.",
  "prompt-design": `Write a reusable prompt. Use the parts that matter from this list: ${promptPartsList}. Say how I can check the answer afterwards.`,
  "build-slice": "Implement the smallest useful part, explain how to test it and flag unfinished work.",
  "evidence-check": "Gather the evidence needed to answer this request. Include source links, dates and uncertainties. Separate verified facts from assumptions.",
  "artifact-package": "Organize the supplied material into the requested format without changing its meaning.",
  "quality-review": "Review the work against the request. Quote each issue, explain its impact and suggest a correction.",
  "next-action": "Turn the approved plan into a checklist of immediate actions, owners and due dates.",
};

const whyStartHere: Record<WorkRole, string> = {
  "scope-framing": "Agreeing on the goal and the unknowns first makes the final plan easier to check.",
  "plan-synthesis": "A planning pass helps put steps in order and spot dependencies before you assign the work.",
  execution: "The request is specific enough to start with a direct answer.",
  "prompt-design": "A reusable brief keeps the Job, Facts and Limits together when you switch tools.",
  "build-slice": "A small working change gives you something you can test before adding more.",
  "evidence-check": "The answer depends on facts you should verify before drawing conclusions.",
  "artifact-package": "You already have the material. The next job is to put it in the requested format.",
  "quality-review": "Starting with a review helps you find errors before spending time on a rewrite.",
  "next-action": "A checklist turns the plan into work someone can take on.",
};

const sourceNotes = {
  local: "Matched in your browser",
  jev: "Task type checked by TypeSafe Jev",
  unavailable: "Jev was unavailable. Matched in your browser instead.",
  unclear: "Jev was unsure. Check the task type before using this local match.",
};

const effortAdvice = {
  light: "A fast mode usually works here. Try more reasoning if a second draft still misses a key detail.",
  moderate: "Use more reasoning if the first draft misses a limit or overlooks a trade-off.",
  heavy: "A reasoning mode can help when several decisions depend on each other. Check each assumption.",
};

type Props = {
  result: GeneratedRouteResult;
  option: RouteOption;
  routing: TaskRoutingController;
  setup: SetupConfigurationController;
  edit: () => void;
};

export function FirstStep({ result, option, routing, setup, edit }: Props) {
  const [feedback, setFeedback] = useState("");
  const { task, hardGateResult } = result;
  const first = option.steps[0];
  const model = setup.configuration?.modelInventory.find((item) => item.id === first?.modelId);
  const manual = result.noSafeGeneratedRoute || !first || first.kind === "manual" || first.kind === "human review" ||
    !model || model.tier === "human" || !hardGateResult.allowedModelIds.includes(model.id);
  const allowed = task.sourcePermissions.filter((item) =>
    first?.sourceIds.includes(item.id) && hardGateResult.allowedSourceIds.includes(item.id));
  const web = allowed.some((item) => item.sourceType === "web");
  const isScope = first?.workRole === "scope-framing";
  const sameHelper = isScope && option.steps[1]?.modelId === first.modelId && option.steps[1]?.workRole === "plan-synthesis";
  const instructionsForStep = sameHelper && task.knowledgeWorkType === "planning"
    ? "State your assumptions, then give me a usable plan in order. Include key decisions, risks and the first thing I can do today."
    : first?.workRole ? instructions[first.workRole] : instructions.execution;
  const why = web && first?.workRole === "execution" ? "This needs current sources. Enable search if available and check the links before relying on the answer."
    : first?.workRole === "execution" && task.knowledgeWorkType === "writing" && !task.requiresCurrentFacts
    ? "You can draft this from the text you provide. Check the tone and any dates before sending."
    : whyStartHere[first?.workRole ?? "execution"];
  const starter = [
    task.description,
    !web && first?.workRole === "evidence-check"
      ? "Check the supplied material for evidence. Identify gaps and ask me for the missing sources."
      : instructionsForStep,
    web ? "Use web search if available. Verify current facts against original sources, with links and dates. If you cannot search, tell me what I need to check."
      : "Do not search the web. Use the details I give you and ask for anything essential that is missing.",
    allowed.length ? `Only use these additional sources if supplied or authorized: ${allowed.map((s) => s.label).join(", ")}.` : "",
    "Do not invent facts, names or figures. Flag missing details for my review.",
    hardGateResult.requiresHumanApproval ? "Return a draft for human approval. Do not publish or send it." : "",
  ].filter(Boolean).join("\n\n");

  async function copy() {
    try {
      await navigator.clipboard.writeText(starter);
      setFeedback("Prompt copied");
    } catch {
      setFeedback("Select the prompt text above and copy it manually.");
    }
  }

  return <section className="firstStep" aria-labelledby="first-title">
    <div className="firstMeta">
      <span>{sourceNotes[result.source]} · {task.knowledgeWorkType}</span>
      <button type="button" className="textLink" onClick={edit}>Edit task</button>
    </div>
    <h3 id="first-title">{manual ? "Start with a manual review" : `Start with ${model.provider}`}</h3>
    <p>{manual ? "Check the privacy level and the tools available to you before sharing anything." : first.modeLabel?.replace(/ for direct execution$/, "") || first.label}</p>
    {manual && <p>{task.sensitivityClass === "public"
      ? "Add a tool that can do this kind of work in My AI Tools, then try the task again."
      : "Keep the material in your approved workspace. Remove identifying details or do the work by hand."}</p>}
    {!manual && <p className="whyStart">{why}</p>}
    <div className="optionSwitch" aria-label="Choose a route">
      {result.routeCard.options.map((route) => <button type="button" key={route.id}
        aria-pressed={route.id === option.id} onClick={() => routing.selectRouteOption(route.id)}>
        {route.label}{route.id === result.routeCard.recommendedOptionId ? " · Recommended" : ""}
      </button>)}
    </div>
    {!manual && <>
      <p className="effortNote">{effortAdvice[analyzeTaskReasoning(task).demand]}
        {option.apiEquivalentCostUsd !== undefined && <small>
          Estimated at US{formatUsd(option.apiEquivalentCostUsd)} for the whole route at pay-per-use rates. Your plan may cover it.
        </small>}
      </p>
      <h4>Your first prompt</h4>
      <div className="starterPrompt">{starter}</div>
      <p className="checkFirst">{task.sensitivityClass !== "public" ? "Use only an approved workspace. Remove sensitive details before copying." :
        "Review the prompt first. Check names, numbers and sources in the answer."}</p>
      <button type="button" className="findMatch" onClick={() => void copy()}><Icon name="copy" /> Copy first prompt</button>
      <span role="status">{feedback}</span>
      <details className="promptTips">
        <summary>How can I improve this prompt?</summary>
        <p>Start with the Job. Pick one detail that would change the answer and add it with “Edit task”.</p>
        <dl>{Object.entries(promptParts).map(([name, question]) =>
          <div key={name}><dt>{name}</dt><dd>{question}</dd></div>)}</dl>
        <p>Afterwards, check one important claim against the original.</p>
      </details>
    </>}
  </section>;
}
