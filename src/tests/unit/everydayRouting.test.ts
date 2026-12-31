import { localClassification } from "../../domain/routing/taskIntent";
import workday from "../guide/cases-workday.json";
import { suppliedOnly } from "../../domain/routing/taskDecomposition";

describe("everyday language in quick routing", () => {
  it("covers the clear workday cases as regressions after the comparison", () => {
    for (const { choose } of Object.values(workday.areas)) {
      for (const [expected, task] of choose) {
        if (expected !== "unclear") expect(localClassification(task).intent, task).toBe(expected);
      }
    }
  });

  it("separates an external link request from supplied material", () => {
    const task = "Find the most recent official figures. Link to the source.";
    expect(localClassification(task)).toEqual({ intent: "research", current: true, citations: true });
    expect(localClassification(task + " Use only the notes I supply.")).toMatchObject({ current: false, citations: false });
  });

  it.each([
    ["Write a script for a YouTube video about a new website.", "writing"],
    ["Create a podcast script on growing herbs.", "writing"],
    ["Write a cover letter for my job application.", "writing"],
    ["Rewrite my website copy to be friendlier.", "writing"],
    ["Write a Python script to resize photos.", "coding"],
    ["My JavaScript code is broken. Help me fix it.", "coding"],
    ["Explain this error message in Python.", "coding"],
    ["Build a simple app for a book club.", "coding"],
    ["Can you check this email for grammar and tone?", "review"],
    ["Please critique this presentation.", "review"],
    ["Summarise my meeting notes into three bullets.", "synthesis"],
    ["What's the weather forecast for Edmonton tomorrow?", "research"],
    ["Find the cheapest flights from Calgary next week.", "research"],
    ["Find current government grants for small businesses.", "research"],
    ["Which mortgage rates changed this week? Give me links.", "research"],
    ["Build a five-day itinerary for Rome.", "planning"],
    ["Make a checklist for moving house.", "planning"],
    ["Plan a school fundraiser.", "planning"],
    ["Make a table of owners and tasks from my notes.", "table"],
    ["Turn my notes into slides.", "slides"],
    ["Give me a prompt to design a study guide.", "prompt"],
    ["Which Excel formula calculates the average?", "analysis"],
    ["Show the monthly trends on a chart.", "analysis"],
    ["Sum up the three biggest variances in a fictional budget.", "synthesis"],
    ["Which of these carriers delivered more orders on time?", "analysis"],
    ["Give me feedback on a draft evacuation notice.", "review"],
    ["Pull the main themes from the staff feedback.", "synthesis"],
    ["We need a pitch deck for the sales meeting.", "slides"],
    ["I need a reusable prompt to draft catalogue text.", "prompt"],
    ["Put the rollout tasks in order of priority.", "planning"],
    ["Fix the web form that drops the shipping date.", "coding"],
    ["Set up a spreadsheet for board motions.", "table"],
    ["Find recent studies on delivery times and give me the sources.", "research"],
    ["Which proposal offers the best value for the board?", "analysis"],
    ["Boil the notes down to one paragraph.", "synthesis"],
    ["Rewrite the web page copy about the summer sale.", "writing"],
    ["Fix the web page copy to sound friendlier.", "writing"],
    ["Write a product description for a deck of cards.", "writing"],
    ["Write a welcome message for a new employee.", "writing"],
    ["Give me feedback on my presentation about grid storage.", "review"],
    ["Write an email asking which option needs more information.", "writing"],
    ["Prepare a short report on the history of web forms.", "writing"],
    ["Turn the session outline into rows for speakers and venues.", "table"],
  ])("recognises %s", (text, intent) => {
    expect(localClassification(text).intent).toBe(intent);
  });

  it.each([
    "Use only the notes I supply.", "Don't use the web.", "No external sources.",
    "Do not browse the web.", "Use only the sources I provide.", "No research needed.",
  ])("respects an explicit source limit in %s", (instruction) => {
    const text = "Compare the latest prices in this document. " + instruction;
    expect(suppliedOnly(text)).toBe(true);
    expect(localClassification(text)).toMatchObject({ current: false, citations: false });
  });

  it("keeps the new research phrases within a supplied-material restriction", () => {
    const request = "Summarise recent studies on school lunches. Use only the notes I supply.";
    expect(localClassification(request)).toEqual({ intent: "synthesis", current: false, citations: false });
  });
});
