import { guideRequest, guideResponse, type GuideDecision, type PreparedDecision } from "./contract";

export type GuideOutcome =
  | { source: "guide"; decision: GuideDecision }
  | { source: "prepared"; decision: PreparedDecision }
  | { source: "local"; reason: "offline" | "blocked" | "unclear" | "access" | "limit" | "unavailable"; retrySeconds?: number };

// Deliberately separate from the unauthenticated Jev demonstration. Never fall back to that endpoint.
export async function requestGuide(input: unknown, signal: AbortSignal, send = fetch): Promise<GuideOutcome> {
  const decoded = guideRequest.safeParse(input);
  if (!decoded.success || signal.aborted) return { source: "local", reason: "blocked" };
  if (globalThis.navigator?.onLine === false) return { source: "local", reason: "offline" };
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(cancel, 4500);
  const unavailable = { source: "local", reason: "unavailable" } as const;
  try {
    const response = await send("/api/ai-guide/v1/check", {
      method: "POST", credentials: "same-origin", cache: "no-store", redirect: "error",
      referrerPolicy: "no-referrer", signal: controller.signal,
      headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify(decoded.data),
    });
    if (controller.signal.aborted) return unavailable;
    if (response.status === 401 || response.status === 403) return { source: "local", reason: "access" };
    if (response.status === 429) {
      const retry = Number(response.headers.get("Retry-After"));
      return { source: "local", reason: "limit",
        retrySeconds: Number.isSafeInteger(retry) && retry > 0 ? retry : undefined };
    }
    if (response.status !== 200 || !/^application\/json(?:;|$)/i.test(response.headers.get("Content-Type") ?? "")) return unavailable;
    const result = guideResponse.safeParse(await response.json());
    if (!result.success || result.data.kind !== decoded.data.kind || controller.signal.aborted) return unavailable;
    if (result.data.status === "unclear") return { source: "local", reason: "unclear" };
    if (!("label" in result.data)) return { source: "prepared", decision: result.data };
    return { source: "guide", decision: result.data };
  } catch {
    return unavailable;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
  }
}
