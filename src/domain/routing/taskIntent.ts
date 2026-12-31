import type { TaskIntake } from "../types";
import { suppliedOnly, textHasBuildIntent } from "./taskDecomposition.ts";

export const intents = {
  writing: ["writing", "draft"],
  synthesis: ["synthesis", "brief"],
  planning: ["planning", "plan"],
  analysis: ["analysis", "answer"],
  coding: ["coding", "code"],
  research: ["research", "brief"],
  review: ["review", "answer"],
  slides: ["packaging", "slide outline"],
  table: ["packaging", "table"],
  prompt: ["writing", "prompt package"],
} as const satisfies Record<string, [TaskIntake["knowledgeWorkType"], TaskIntake["outputType"]]>;

export type Intent = keyof typeof intents;
export type Classification = { intent: Intent; current: boolean; citations: boolean };

export function localClassification(description: string): Classification {
  const text = description.toLowerCase().trim().replace(/\s+/g, " ");
  const match = (pattern: RegExp) => pattern.test(text);
  const localOnly = suppliedOnly(text);
  const citations = !localOnly && match(/\b(citations?|cite|link to the (?:source|agency|report|study)|(?:with|include|give me|add) (?:the )?(?:links|sources)|source links|references)\b/);
  const current = !localOnly && (
    match(/\b(latest|most recent (?:official|public|rules?|figures?|reports?|data|prices?|research|studies|guidance)|up[- ]to[- ]date|today['’]s (?:prices?|rates?|news)|live scores?|opening hours|weather|forecast for|recent studies|current (?:\w+ ){0,2}(?:prices?|facts?|rates?|rules?|news|pricing|grants?|offers?|laws?|regulations?|listings?))\b/) ||
    match(/\b(?:cheapest|find|compare|book|search for)\b.*\b(?:flights?|airfares?|hotels?|ticket prices?|train times?|available grants?)\b/) ||
    match(/\b(?:rates?|prices?|news|what changed|events?|who won|results?|what happened)\b.*\b(?:today|yesterday|this week|this month|right now)\b/)
  );
  let intent: Intent = "writing";
  if (match(/\b(write|draft|create|design|give me|reusable)\b.{0,25}\bprompts?\b/) ||
      match(/\b(instructions|template|request) (?:i can )?(?:(?:give|paste) )?(?:(?:in)?to )?(?:an? )?(?:ai|chatgpt|claude|gemini)\b/)) intent = "prompt";
  else if (match(/^(?:(?:can|could|would) you |please |help me )*(review|critique|audit|proofread|check|look over|give me feedback on|is (?:there )?anything missing|point out (?:the )?gaps|find (?:holes|flaws|gaps)|tell me where .{1,60} breaks? down)\b/) && !current) intent = "review";
  else if (textHasBuildIntent(text)) intent = "coding";
  else if (match(/\b(slides?|(?:slide|pitch) deck|deck about|presentation)\b/)) intent = "slides";
  else if (match(/\b(into|as|in|create|make|build|produce|generate|give me|set up) (?:a |an |the )?(?:simple |comparison |summary )?(?:table|spreadsheet|grid)\b|\b(tabulate|comparison table|into (?:rows|columns))\b/)) intent = "table";
  else if (match(/\b(rewrite|rephrase|polish|proofread|translate|shorten|(?:video|youtube|podcast) script|(?:write|draft) (?:an? )?(?:email|message|letter))\b/)) intent = "writing";
  else if (match(/\b(plan|^sequence|work backwards? from|in (?:the )?(?:right |correct )?sequence|roadmap|itinerary|timeline|schedule|milestones|checklist|agenda|map out the steps|order of (?:tasks|steps)|put .{1,55} in order(?! to))\b/)) intent = "planning";
  else if (current || citations || (!localOnly && match(/\b(research|look up|find sources|search the web)\b/))) intent = "research";
  else if (match(/\b(compare|analy[sz]e|weigh|pros and cons|choose between|evaluate|formula|chart|graph|calculate|work out the (?:cost|price|rate)|figure out why|what['’]s driving|which .{1,65} (?:more|less|most|best value|cheaper|faster))\b/)) intent = "analysis";
  else if (match(/\b(summari[sz]e|distill?|reduce .{1,55} to (?:the )?(?:main|key)|condense|recap|summary|action items|sum up|gist of|boil .{1,55} down|(?:main|key) (?:themes|takeaways|dates|complaints|points))\b/)) intent = "synthesis";
  return { intent, current, citations };
}

// The only field eligible for the opt-in check is the short, shareable description.
export function canClassify(text: string, sensitivity: string, sources: readonly string[]) {
  return sensitivity === "public" && sources.length === 0 && text.trim().length > 0 && text.length <= 600 &&
    !hasPrivateMarkers(text);
}

// Shared by both checks. Keep the legacy demo's separate 600-character cap.
export function hasPrivateMarkers(text: string) {
  return /(?:@|\b(?:private|internal|confidential|regulated|password|secret|api[ _-]?key|access token|ssn|patient|payroll)\b|\d[\d ()-]{8,}\d)/i.test(text);
}
