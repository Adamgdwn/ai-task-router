// @vitest-environment node
import { DatabaseSync } from "node:sqlite";
import { handleClassification } from "../../../server/handler";
import { onRequest, reserveSql } from "../../../functions/api/classify";
import { canClassify, localClassification } from "../../domain/routing/taskIntent";
import { quickRoute } from "../../ui/state/quickRoute";
import type { TaskRoutingController } from "../../ui/state/useTaskRouting";

const description = "Sketch out how to get a community garden going in April.";
const publicTask = { description, sensitivity: "public", consent: true };
const origin = "https://router.example";
function request(input: unknown = publicTask, from = origin) {
  const body = JSON.stringify(input);
  return new Request(origin + "/api/classify", {
    method: "POST",
    headers: { origin: from, "Content-Type": "application/json", "Content-Length": String(Buffer.byteLength(body)) },
    body,
  });
}
function reply(confidence = 0.95, choice = "planning", chance = 0.92) {
  return Response.json({
    answers: {
      task: { type: "choice", choice, confidence, probabilities: { [choice]: chance, unclear: 1 - chance } },
      current: { type: "noul", noul: 0.95 }, citations: { type: "noul", noul: 0.08 },
    },
    usage: { input_tokens: 600 },
  });
}
const allow = async () => true;

describe("one-shot Jev classifier", () => {
  it("sends only the description and three fixed questions in one request", async () => {
    const send = vi.fn<typeof fetch>().mockResolvedValue(reply());
    const response = await handleClassification(request(), "test", allow, send);
    expect(await response.json()).toEqual({ intent: "planning", current: true, citations: false });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(send).toHaveBeenCalledTimes(1);
    const [url, init] = send.mock.calls[0];
    expect(url).toBe("https://api.typesafe.ai/v1/systemone");
    const body = JSON.parse(String(init?.body));
    expect(body.state).toEqual({ description });
    expect(body.model).toBe("jev-1.16.0");
    expect(Object.keys(body.questions)).toEqual(["task", "current", "citations"]);
  });

  it.each([
    { ...publicTask, consent: false }, { ...publicTask, sensitivity: "internal" },
    { ...publicTask, files: [] }, { ...publicTask, description: " " },
    { ...publicTask, description: "x".repeat(601) }, { ...publicTask, description: "Email someone@example.org" },
  ])("rejects ineligible input before consuming quota", async (input) => {
    const reserve = vi.fn(allow);
    const response = await handleClassification(request(input), "test", reserve);
    expect(response.status).toBe(400);
    expect(reserve).not.toHaveBeenCalled();
  });

  it("requires same origin, operator enablement, server key and available quota", async () => {
    const send = vi.fn<typeof fetch>();
    expect((await handleClassification(request(publicTask, "https://elsewhere.example"), "test", allow, send)).status).toBe(403);
    expect((await handleClassification(request(), "test", async () => false, send)).status).toBe(429);
    expect((await onRequest({ request: request(), env: { TYPESAFE_API_KEY: "test" } })).status).toBe(503);
    expect((await onRequest({ request: request(), env: { JEV_ENABLED: "true", TYPESAFE_API_KEY: "test" } })).status).toBe(503);
    expect(send).not.toHaveBeenCalled();
  });

  it("caps the shared quota with a single atomic update per check", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec("CREATE TABLE router_checks (day TEXT PRIMARY KEY, used INTEGER NOT NULL)");
      const reserve = db.prepare(reserveSql);
      expect(reserve.get()?.used).toBe(1);
      db.exec("UPDATE router_checks SET used = 999");
      expect(reserve.get()?.used).toBe(1000);
      expect(reserve.get()).toBeUndefined();
      db.exec("UPDATE router_checks SET day = '2000-01-01'");
      expect(reserve.get()?.used).toBe(1);
    } finally {
      db.close();
    }
  });

  it("abstains on low confidence, a close vote or no match and rejects unexpected responses", async () => {
    for (const result of [reply(0.4), reply(0.92, "analysis", 0.52), reply(1, "unclear")]) {
      const response = await handleClassification(request(), "test", allow, async () => result);
      expect(response.status).toBe(200);
      expect(await response.json()).toBeNull();
    }
    for (const bad of [reply(1, "publish"), Response.json({}), new Response("private detail", { status: 429 })]) {
      const response = await handleClassification(request(), "test", allow, async () => bad);
      expect(response.status).toBe(503);
      expect(await response.json()).toBeNull();
    }
  });
});

describe("quick routing", () => {
  const draft: TaskRoutingController["draft"] = {
    id: "", title: "", description, templateId: "custom", dmaicPhase: "not applicable", lifecycleStage: "draft",
    knowledgeWorkType: "writing", outputType: "draft", qualityBar: "standard", sensitivityClass: "public",
    requiresCurrentFacts: false, requiresCitations: false, publicFacing: false, costPreference: "balanced",
    energyPreference: "balanced", requestedSourceIds: [],
  };
  const signal = new AbortController().signal;
  afterEach(() => vi.unstubAllGlobals());

  it("keeps local routing the default and blocks sensitive tasks or sources even with stale consent", async () => {
    const send = vi.fn();
    vi.stubGlobal("fetch", send);
    expect((await quickRoute(draft, false, signal)).source).toBe("local");
    expect((await quickRoute({ ...draft, requestedSourceIds: ["local-files"] }, true, signal)).source).toBe("local");
    expect((await quickRoute({ ...draft, sensitivityClass: "confidential" }, true, signal)).source).toBe("local");
    expect(canClassify("Private payroll", "public", [])).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it("uses the semantic judgment without relaxing existing evidence requirements", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ intent: "planning", current: true, citations: false }));
    const plan = await quickRoute({ ...draft, requiresCitations: true }, true, signal);
    expect(plan.source).toBe("jev");
    expect(plan.draft).toMatchObject({ knowledgeWorkType: "planning", outputType: "plan", requiresCurrentFacts: true, requiresCitations: true });
  });

  it("uses local rules for a network failure, uncertainty or invalid server answer", async () => {
    const send = vi.fn().mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(Response.json(null)).mockResolvedValueOnce(Response.json({ intent: "unknown" }));
    vi.stubGlobal("fetch", send);
    for (const source of ["unavailable", "unclear", "unavailable"]) {
      const result = await quickRoute({ ...draft, description: "Plan a community festival." }, true, signal);
      expect(result.source).toBe(source);
      expect(result.draft.outputType).toBe("plan");
    }
  });

  it.each([
    ["Rewrite our website copy for a friendlier welcome.", "writing"],
    ["Create a website for a florist", "coding"],
    ["Build a travel itinerary for two days", "planning"],
    ["Summarize meeting notes into action items.", "synthesis"],
    ["Compare latest prices with sources.", "research"],
    ["Review the draft agreement.", "review"],
    ["Compare the two options.", "analysis"],
  ])("classifies %s offline", (text, intent) => {
    expect(localClassification(text).intent).toBe(intent);
  });
});
