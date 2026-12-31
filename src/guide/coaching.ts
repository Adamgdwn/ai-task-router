import { intents, localClassification } from "../domain/routing/taskIntent";
import type { TaskRoutingController } from "../ui/state/useTaskRouting";
import type { GuideDecision, GuideKind, GuideLabel } from "./contract";

export const names: Record<GuideKind, string> = {
  choose: "Help me choose", prompt: "Check my prompt", safety: "Am I doing this safely?",
  stuck: "I’m stuck",
};

export const questions: Record<GuideKind, string> = {
  choose: "What do you need to make?",
  prompt: "Your practice prompt",
  safety: "What are you about to do?",
  stuck: "What are you stuck on?",
};

export const examples: Record<GuideKind, string> = {
  choose: "I need a short update for a team meeting.",
  prompt: "Write a welcome note for a new volunteer.",
  safety: "Can I use a photo from a public website in a poster?",
  stuck: "I can see two different totals. Where should I start?",
};

// Keep the v1 labels stable. A label can point to several related parts,
// so ask the learner which detail would help without declaring it missing.
export const promptFocus: Record<GuideLabel<"prompt">, string> = {
  goal: "Job or Why",
  audience: "Reader",
  context: "Role, Background or Facts",
  format: "Shape",
  constraints: "Limits",
  verification: "After you get an answer",
};

export const localHints: Record<GuideKind, string> = {
  choose: "Start with the tools you already have. Use a fast mode for a short rewrite. Compare options or check sources before relying on a complex result.",
  prompt: "Start with the Job. What should the tool make? Then add the Reader or one of your Limits if that changes the result.",
  safety: "Remove identifying details. Check permission to share and ask a qualified person to review decisions that affect others.",
  stuck: "Find the first instruction you can explain in your own words. What is unclear about the next one?",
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
    goal: "What should the tool make, and what will it help someone do? Try “Make a ___ so we can ___.”",
    audience: "Who will read this? Add one detail that changes the wording, such as “for someone on their first shift”.",
    context: "What would a new helper need to know? Add one detail about your role, the situation or the facts they can use.",
    format: "What would be easiest to use? Try a format and a length, like “a checklist with three short steps”.",
    constraints: "What should the tool leave out or keep unchanged? Give it one rule, like “leave unknown dates blank”.",
    verification: "Which mistake would matter most? Check that claim against the original source before using the answer.",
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
