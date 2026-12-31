import { intents, localClassification } from "../domain/routing/taskIntent";
import type { TaskRoutingController } from "../ui/state/useTaskRouting";
import type { GuideDecision, GuideKind, GuideLabel } from "./contract";

export const names: Record<GuideKind, string> = {
  choose: "Help me choose", prompt: "Check my prompt", safety: "Am I doing this safely?",
  stuck: "I’m stuck", next: "What should I do next?",
};

export const localHints: Record<GuideKind, string> = {
  choose: "Start with the tools you already have. Use a fast mode for a short rewrite. Compare options or check sources before relying on a complex result.",
  prompt: "Name the result, the reader and one limit. How will you check that the result is useful?",
  safety: "Remove identifying details. Check permission to share and ask a qualified person to review decisions that affect others.",
  stuck: "Find the first instruction you can explain in your own words. What is unclear about the next one?",
  next: "Try the last skill on a made-up example. What would you check before using it at work?",
};

const hints: { [K in GuideKind]: Record<GuideLabel<K>, string> } = {
  choose: {
    writing: "For a first draft, start with a fast writing mode. Give it the reader and tone.",
    synthesis: "Start with a tool that can read the whole source. Check one summary point against the original.",
    planning: "List the dependencies first. A reasoning mode can help when changing one step affects several others.",
    analysis: "Pick the criteria yourself. A reasoning mode can help compare trade-offs, but check the numbers independently.",
    coding: "Use a coding-capable tool. Describe a small test you can run before accepting changes.",
    research: "Choose a tool with search and accessible sources. Check dates and open the original documents.",
    review: "Give your reviewer one success criterion. Check each proposed change against the original.",
    slides: "Decide what the audience should remember before choosing a presentation tool.",
    table: "Choose the columns and units yourself. Check a sample row before trusting the table.",
    prompt: "Write down the outcome and an example of success. A fast writing mode is usually enough for a first attempt.",
  },
  prompt: {
    goal: "What decision or action should the result support? Start your prompt with that outcome.",
    audience: "Who will read this? Add one detail about what they already know.",
    context: "What background is missing? Add a fictional example or a short, approved fact.",
    format: "Would a checklist, table or paragraph be easiest to use? Choose one and set a length.",
    constraints: "What must stay unchanged? Give one limit and say what the tool should leave out.",
    verification: "How will you catch a wrong claim? Ask for sources or flag anything the tool cannot verify.",
  },
  safety: {
    privacy: "Could a detail identify a person or organization? Replace real details with invented ones before sharing.",
    authorization: "Who owns this information? Check permission and the approved tool list before proceeding.",
    stakes: "Who could be affected by a mistake? Keep the decision with an accountable, qualified person.",
    verification: "Which claim would matter most if it were wrong? Check it against the original source.",
  },
  stuck: {
    terminology: "Pick the unfamiliar term. Find its definition in the lesson and explain it in one sentence.",
    example: "Find the worked example. Change one fictional detail and predict what changes before checking.",
    first_step: "Write the first action as a verb and a noun. Try just that step on a practice example.",
    verification: "Find a fact you already know. Does the result agree? Trace any mismatch back to the source.",
  },
  next: {
    practise: "Try the skill on a fresh fictional task before opening the example solution.",
    compare: "Try two prompts that differ by one instruction. Compare the results using the same criterion.",
    verify: "Check one claim against its source. Mark what is supported, uncertain or missing.",
    reflect: "Explain one choice you made. What evidence would make you change your mind?",
  },
};

export function coachingHint(decision: GuideDecision) {
  const choices: Readonly<Record<string, string>> = hints[decision.kind];
  return choices[decision.label];
}

// Preserve every local gate and user requirement. A label can only add evidence needs.
export function choiceDraft(draft: TaskRoutingController["draft"], description: string,
    choice?: Extract<GuideDecision, { kind: "choose" }>) {
  const local = localClassification(description);
  const [knowledgeWorkType, outputType] = intents[choice?.label ?? local.intent];
  return { ...draft, id: "", title: "", templateId: "custom" as const, description, knowledgeWorkType, outputType,
    requiresCurrentFacts: draft.requiresCurrentFacts || local.current || Boolean(choice?.current),
    requiresCitations: draft.requiresCitations || local.citations || Boolean(choice?.citations) };
}
