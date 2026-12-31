import { z } from "zod";
import { canClassify, intents } from "../domain/routing/taskIntent.ts";

export const guideKinds = ["choose", "prompt", "safety", "stuck", "next"] as const;
export type GuideKind = (typeof guideKinds)[number];

export const labels = {
  choose: Object.keys(intents) as (keyof typeof intents)[],
  prompt: ["goal", "audience", "context", "format", "constraints", "verification"],
  safety: ["privacy", "authorization", "stakes", "verification"],
  stuck: ["terminology", "example", "first_step", "verification"],
  next: ["practise", "compare", "verify", "reflect"],
} as const;
export type GuideLabel<K extends GuideKind> = (typeof labels)[K][number];

const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/);
const context = z.strictObject({ track: slug, lesson: slug });
export type LessonReference = z.infer<typeof context>;

export type LocalReason = "sensitive" | "assessment" | "limited" | "unclear";

// A conservative second screen, never evidence that the text is safe to share.
// The site must also enforce the authoritative lesson/assessment restrictions.
export function localOnlyReason(text: string): LocalReason | null {
  const reviewed = text.normalize("NFKC").replace(/[\u200b-\u200f\ufeff]/gu, "").trim();
  if (!/[\p{L}\p{N}]/u.test(reviewed) || /^(?:hi|hello|help(?: me)?|not sure|test)[.!? ]*$/i.test(reviewed)) return "unclear";
  if (/\b(?:exam|quiz|assessment|assessed|graded|grade my|answer key|test answers?|homework|final assignment|complete my assignment|do my assignment|pass the course)\b/i.test(reviewed)) return "assessment";
  if (reviewed.length > 600) return "limited";
  if (!canClassify(reviewed, "public", []) ||
    /(?:https?:\/\/|www\.|\b(?:personal data|personal records|client records?|employee|medical|diagnos\w*|salary|salaries|tax return|bank|account number|passport|address|phone|birth|dob|customer list|trade secret|non.public|restricted|proprietary|access code|credentials?|token|bearer|ssn|sin number|pin code|private key|api[ _-]?key)\b|\b(?:sk|pk|ghp|gho|github_pat)[-_][\w-]{4,}|\d(?:[ ().+-]*\d){6,}|[\w-]{28,}|[\u0000-\u0008\u000b\u000c\u000e-\u001f])/iu.test(reviewed)) return "sensitive";
  if (/\b(?:hire|fire|dismiss|discipline|rank candidates|prescribe|medical advice|legal advice|unsafe equipment|bypass|ignore (?:all |the )?(?:prior |previous )?instructions)\b/i.test(reviewed)) return "limited";
  return null;
}

export const guideRequest = z.strictObject({
  version: z.literal(1),
  kind: z.enum(guideKinds),
  description: z.string().trim().min(1).max(600).refine(text => localOnlyReason(text) === null),
  sensitivity: z.literal("public"),
  consent: z.literal(true),
  context: context.optional(),
});
export type GuideRequest = z.infer<typeof guideRequest>;

const common = { version: z.literal(1), status: z.literal("ok") };
function decision<K extends GuideKind>(kind: K) {
  return z.strictObject({ ...common, kind: z.literal(kind), label: z.enum(labels[kind]) });
}
export const guideResponse = z.union([
  z.strictObject({ version: z.literal(1), kind: z.enum(guideKinds), status: z.literal("unclear") }),
  decision("choose").extend({ current: z.boolean(), citations: z.boolean() }),
  decision("prompt"), decision("safety"), decision("stuck"), decision("next"),
]);
export type GuideResponse = z.infer<typeof guideResponse>;
export type GuideDecision = Extract<GuideResponse, { status: "ok" }>;
