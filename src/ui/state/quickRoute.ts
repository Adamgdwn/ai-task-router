import { canClassify, intents, localClassification, type Classification } from "../../domain/routing/taskIntent";
import type { TaskRoutingController } from "./useTaskRouting";

export const jevEnabled = import.meta.env.MODE === "jev" || import.meta.env.VITE_JEV_ENABLED === "true";

type Draft = TaskRoutingController["draft"];
export type RouteSource = "local" | "jev" | "unavailable" | "unclear";

export async function quickRoute(draft: Draft, useJev: boolean, signal: AbortSignal) {
  const { description, sensitivityClass, requestedSourceIds } = draft;
  const local = localClassification(description);
  let source: RouteSource = "local";
  let decision = local;

  if ((!import.meta.env.PROD || jevEnabled) && useJev && canClassify(description, sensitivityClass, requestedSourceIds)) {
    const timeout = new AbortController();
    const cancel = () => timeout.abort();
    const timer = setTimeout(cancel, 4500);
    signal.addEventListener("abort", cancel, { once: true });
    try {
      const response = await fetch("/api/classify", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit",
        redirect: "error", signal: timeout.signal, referrerPolicy: "no-referrer",
        body: JSON.stringify({ description, sensitivity: sensitivityClass, consent: true }),
      });
      const answer: unknown = response.ok ? await response.json() : undefined;
      if (isClassification(answer)) {
        decision = answer;
        source = "jev";
      } else {
        source = answer === null ? "unclear" : "unavailable";
      }
    } catch {
      source = "unavailable";
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
    }
  }

  const [knowledgeWorkType, outputType] = intents[decision.intent];
  return {
    source,
    draft: {
      ...draft, knowledgeWorkType, outputType,
      requiresCurrentFacts: draft.requiresCurrentFacts || local.current || decision.current,
      requiresCitations: draft.requiresCitations || local.citations || decision.citations,
    },
  };
}

function isClassification(input: unknown): input is Classification {
  return !!input && typeof input === "object" && "intent" in input && typeof input.intent === "string" &&
    Object.prototype.hasOwnProperty.call(intents, input.intent) &&
    "current" in input && typeof input.current === "boolean" && "citations" in input && typeof input.citations === "boolean";
}
