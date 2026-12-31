import { canClassify } from "../src/domain/routing/taskIntent.ts";
import { classify } from "./jev.ts";

const json = (body: unknown, status = 200) => Response.json(body, {
  status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
});

export async function handleClassification(
  request: Request, key: string | undefined, reserve: () => Promise<boolean>, send = fetch,
) {
  if (request.method !== "POST") return json(null, 405);
  if (!key) return json(null, 503);
  if (request.headers.get("origin") !== new URL(request.url).origin) return json(null, 403);
  if (request.headers.get("content-type") !== "application/json") return json(null, 415);
  const length = Number(request.headers.get("content-length"));
  if (!Number.isInteger(length) || length < 1 || length > 4096) return json(null, 413);
  const input = await request.json().catch(() => null);
  if (typeof input?.description !== "string" || input.consent !== true ||
      input.sensitivity !== "public" || Object.keys(input).length !== 3 ||
      !canClassify(input.description, input.sensitivity, [])) return json(null, 400);
  try {
    if (!await reserve()) return json(null, 429);
    const { result } = await classify(input.description.trim(), key, send);
    return json(result);
  } catch {
    // Never echo upstream messages, credentials or task text.
    return json(null, 503);
  }
}
