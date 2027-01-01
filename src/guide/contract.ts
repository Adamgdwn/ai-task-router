import { z } from "zod";
import { screenExample } from "./screen.ts";
import { intents } from "../domain/routing/taskIntent.ts";

export const guideKinds = ["choose", "prompt", "safety", "stuck"] as const;
export type GuideKind = (typeof guideKinds)[number];

// The website should enforce this list before reserving a paid call. This is a
// product rollout choice only. It grants no access to a course or account.
export const pilotKinds: readonly GuideKind[] = Object.freeze(["choose", "safety", "stuck"] as const);

export const labels = {
  choose: Object.keys(intents) as (keyof typeof intents)[],
  prompt: ["goal", "audience", "context", "format", "constraints", "verification"],
  safety: ["privacy", "authorization", "stakes", "verification"],
  stuck: ["terminology", "example", "first_step", "verification"],
} as const;
export type GuideLabel<K extends GuideKind> = (typeof labels)[K][number];

const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/);
const context = z.strictObject({ track: slug, lesson: slug });
export type LessonReference = z.infer<typeof context>;

export type LocalReason = "sensitive" | "assessment" | "limited" | "unclear";

export function descriptionLimit(kind: GuideKind) {
  return kind === "prompt" ? 1200 : 600;
}

export function localOnlyReason(text: string, kind: GuideKind): LocalReason | null {
  return text.trim().length > descriptionLimit(kind) ? "limited" : screenExample(text);
}

export const guideRequest = z.strictObject({
  version: z.literal(1),
  kind: z.enum(guideKinds),
  description: z.string().trim().min(1).max(1200),
  sensitivity: z.literal("public"),
  consent: z.literal(true),
  context: context.optional(),
}).refine(({ kind, description }) => localOnlyReason(description, kind) === null);
export type GuideRequest = z.infer<typeof guideRequest>;

const common = { version: z.literal(1), status: z.literal("ok") };
function decision<K extends GuideKind>(kind: K) {
  return z.strictObject({ ...common, kind: z.literal(kind), label: z.enum(labels[kind]) });
}
export const preparedId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/).refine(id => id !== "none");
const preparedResponse = z.union([
  z.strictObject({ ...common, kind: z.literal("stuck"), answer: preparedId }),
  z.strictObject({ version: z.literal(1), kind: z.literal("stuck"), status: z.literal("near"),
    answers: z.array(preparedId).min(1).max(3).refine(ids => new Set(ids).size === ids.length) }),
]);
export type PreparedDecision = z.infer<typeof preparedResponse>;
export const guideResponse = z.union([
  z.strictObject({ version: z.literal(1), kind: z.enum(guideKinds), status: z.literal("unclear") }),
  decision("choose").extend({ current: z.boolean(), citations: z.boolean() }),
  decision("prompt"), decision("safety"), decision("stuck"),
  preparedResponse,
]);
export type GuideResponse = z.infer<typeof guideResponse>;
export type GuideDecision = Extract<GuideResponse, { status: "ok"; label: string }>;
