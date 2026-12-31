// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { guideModelInput } from "../../../server/guideDecisions";
import { labels, pilotKinds, guideRequest } from "../../guide/contract";
import { firstBlank, parts, prepareEdit, promptSlots } from "../../guide/practice";
import workday from "../guide/cases-workday.json";
import marketing from "../guide/cases-marketing.json";
import trial from "../guide/workday-results.json";

describe("practise one prompt change without sending it", () => {
  it("uses only explicit headings and prefers a missing job", () => {
    expect(promptSlots("My job: review the plan.\nAuthor: fake")).toEqual([]);
    for (const blank of ["", "___", "[ ]", "TBD", "??"]) {
      const draft = "role: \r\njob: " + blank + "\r\nREADER: Team";
      expect(firstBlank(draft)?.part).toBe("Job");
    }
    expect(firstBlank("JOB: Summarize.\nFACTS:\n1. One\n2. Two")).toBeUndefined();
    expect(firstBlank("Use a friendly tone.")).toBeUndefined();
  });

  it("preserves the other lines including Unicode and prefers the empty occurrence", () => {
    const draft = "JOB: 🎁\nReader: Us\nREADER: ___ \nShape: Three lines";
    const edit = prepareEdit(draft, "Reader", 1200)!;
    expect(edit.text).toBe(draft);
    expect(draft.slice(edit.start, edit.end)).toBe("___");
    expect(draft.slice(0, edit.start) + "You" + draft.slice(edit.end)).toBe(draft.replace("___", "You"));
    const job = prepareEdit(draft, "Job", 1200)!;
    expect(draft.slice(job.start, job.end)).toBe("🎁");
  });

  it("adds only the chosen empty label, leaving room for an answer", () => {
    for (const part of parts) {
      const expected = "Draft.\n\n" + part.toUpperCase() + ": ";
      expect(prepareEdit("Draft.", part, expected.length)).toBeUndefined();
      const edit = prepareEdit("Draft.", part, expected.length + 1)!;
      expect(edit).toEqual({ text: expected, start: expected.length, end: expected.length });
      expect(firstBlank(edit.text)?.part).toBe(part);
      expect(prepareEdit(edit.text, part, 1200)).toEqual(edit);
    }
  });
});

describe("recorded fictional workday comparison, no external calls", () => {
  it("uses the original examples and a single label question for production prompts", () => {
    const bytes = readFileSync("src/tests/guide/cases-workday.json", "utf8").replace(/\r\n/g, "\n");
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(trial.sha256);
    expect(Object.keys(workday.areas)).toHaveLength(9);
    for (const group of Object.values(workday.areas)) {
      for (const kind of ["choose", "prompt"] as const) {
        expect(group[kind]).toHaveLength(kind === "choose" ? 4 : 5);
        expect(group[kind].filter(([want]) => want === "unclear")).toHaveLength(1);
        for (const [want, description] of group[kind]) {
          expect([...labels[kind], "unclear"]).toContain(want);
          const request = { kind, description, consent: true, sensitivity: "public", version: 1 };
          expect(guideRequest.safeParse({ ...request, consent: false }).success).toBe(false);
          const input = guideModelInput(request);
          expect(input.state).toEqual({ description });
          expect(Object.keys(input.questions)).toEqual(kind === "choose" ? ["label", "current", "citations"] : ["label"]);
        }
      }
    }
  });

  it("keeps regression prompts separate and reports unanswered cases alongside accuracy", () => {
    const cases = Object.values(workday.areas).flatMap(group =>
      (["choose", "prompt"] as const).flatMap(kind => group[kind].map(([want]) => ({ kind, want }))));
    const expected = [...cases, ...marketing.cases.filter(c => c.kind === "prompt").map(c => ({ kind: "regression", want: c.want[0] }))];
    expect(expected).toHaveLength(88);
    expect(trial.rows).toHaveLength(expected.length);
    const rows = trial.rows.map(([id, before, after, tokens], index) => {
      expect(id).toBe(index);
      return { ...expected[index], before, after, tokens: Number(tokens) };
    });
    expect(rows.reduce((sum, r) => sum + r.tokens, 0)).toBe(60202);
    function counts(kind: string, key: "before" | "after") {
      const set = rows.filter(row => row.kind === kind);
      const clear = set.filter(r => r.want !== "unclear");
      return [clear.filter(r => r[key] === r.want).length, clear.filter(r => r[key] !== "unclear").length,
        clear.length, set.filter(r => r.want === "unclear" && r[key] === "unclear").length];
    }
    expect(counts("choose", "before")).toEqual([18, 27, 27, 0]);
    expect(counts("choose", "after")).toEqual([27, 27, 27, 9]);
    expect(counts("prompt", "before")).toEqual([21, 26, 36, 9]);
    const revised = counts("prompt", "after");
    expect(revised).toEqual([24, 28, 36, 9]);
    expect(revised[0] / revised[1]).toBeLessThan(workday.passMark.rightWhenItAnswers);
    expect(counts("regression", "after")).toEqual([3, 4, 6, 1]);
    expect(pilotKinds).toEqual(["choose", "safety", "stuck"]);
    expect(Object.isFrozen(pilotKinds)).toBe(true);
  });
});
