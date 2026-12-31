import { localClassification } from "../../domain/routing/taskIntent";
import { suppliedOnly } from "../../domain/routing/taskDecomposition";

describe("everyday language in quick routing", () => {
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
});
