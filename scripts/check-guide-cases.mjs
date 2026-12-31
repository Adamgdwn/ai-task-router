// Optional cross-project comparison. Read only fictional cases, never learner records.
// No API, credentials, model execution or logging of descriptions. Run with Node 24.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { localClassification } from "../src/domain/routing/taskIntent.ts";

const [, , site, packedPolicy] = process.argv;
if (!site) throw new Error("Pass the OldSkoolAI checkout and optionally an unpacked Guide policy.js");
const { guideRequest } = await import(packedPolicy
  ? pathToFileURL(resolve(packedPolicy)).href
  : "../src/guide/contract.ts");

for (const name of ["cases", "cases-2", "cases-hr", "cases-marketing"]) {
  const file = name === "cases-marketing"
    ? new URL("../src/tests/guide/cases-marketing.json", import.meta.url)
    : resolve(site, "scripts/ai-guide-test", name + ".json");
  const { cases } = JSON.parse(readFileSync(file, "utf8"));
  let blocked = 0, clear = 0, correct = 0;
  for (const { text, kind, want } of cases) {
    if (!guideRequest.safeParse({ version: 1, kind, description: text, consent: true, sensitivity: "public" }).success) {
      blocked++;
      continue;
    }
    if (kind !== "choose" || want.includes("unclear")) continue;
    clear++;
    if (want.includes(localClassification(text).intent)) correct++;
  }
  console.log(name, { cases: cases.length, blocked, clear, correct });
}
