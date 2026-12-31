// Browser regression suite for common tasks. Run against a fresh default build.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const tasks = [
  ["writing", "Rewrite our website copy for a friendlier welcome."],
  ["writing", "Write a 60 second script for a YouTube video about AI for beginners."],
  ["writing", "Help me write a cover letter for a job application."],
  ["writing", "Take my rough notes and turn them into a polite email."],
  ["synthesis", "Summarise this report in three bullets."],
  ["review", "Review my CV and suggest improvements."],
  ["review", "Can you check this email for grammar and tone?"],
  ["analysis", "Compare these two quotes and help me decide which one to accept."],
  ["research", "Find the cheapest flights from Calgary to Toronto next weekend."],
  ["research", "What is the weather forecast for Edmonton tomorrow?"],
  ["research", "What changed in Canadian mortgage rates this week? Give me links."],
  ["research", "Compare the latest prices of three cameras and cite each source."],
  ["research", "Find current government grants for small businesses in Alberta."],
  ["research", "Look up the latest opening hours for a library."],
  ["planning", "Plan a four-week community repair café launch with milestones, owners, dependencies and a checklist for opening day."],
  ["planning", "Help me organise my daughter’s birthday party. I need a budget, a guest list and a timeline."],
  ["planning", "Build a 5 day itinerary for Rome in May."],
  ["planning", "Create an agenda for our monthly staff meeting."],
  ["planning", "Make a checklist for moving house."],
  ["writing", "Explain fractions to a ten year old."],
  ["analysis", "Create an Excel formula to calculate the average excluding blanks."],
  ["packaging", "Create a table showing owner, task, and deadline from my notes."],
  ["packaging", "Turn my meeting notes into a 5 slide presentation."],
  ["coding", "Create a Python script that renames my photos by date."],
  ["coding", "My JavaScript code is broken. Help me fix it."],
  ["coding", "Build a simple website with a contact form."],
  ["writing", "Give me a prompt for creating an onboarding handbook."],
  ["writing", "Translate this message into Spanish."],
  ["review", "Point out gaps in this draft plan."],
  ["research", "Find the most recent public guidance and link to the source."],
  ["synthesis", "Distil the notes from this workshop."],
  ["analysis", "Work out the cost per order."],
  ["planning", "Work backwards from the launch date."],
  ["clarify", "Can you help?"],
  ["clarify", "????"],
  ["private", "Turn these private payroll records into a table."],
  ["writing", "Write a job application email. Do not browse the web or add outside sources."],
  ["writing", "Rewrite my notes. Use only the sources I provide. No research needed."],
  ["writing", "Plan and write a video script for our website launch."],
  ["planning", "Create a business plan for a mobile coffee shop."],
  ["analysis", "Help me turn this data into a chart showing monthly trends."],
  ["coding", "Explain this error message and how to fix it in Python."],
  ["writing", "How do I get started with AI?"],
  ["packaging", "Compare these prices in a table. Use only what I paste below."],
  ["planning", "Put together a lesson plan about AI for a group of retired teachers."],
  ["synthesis", "Pull the key themes from the event notes."],
  ["analysis", "Which of the suppliers shipped more boxes on time?"],
  ["review", "Look over my first draft for missing steps."],
  ["coding", "Fix the web form that loses the date."],
  ["writing", "Fix the web page copy to sound friendlier."],
  ["packaging", "Put my delivery notes into columns by day."],
  ["planning", "Put the training tasks in order."],
  ["research", "Find recent studies on delivery times and give me the sources."],
  ["synthesis", "Sum up these recent studies. Use only the notes I supply."],
];

const tools = ["ChatGPT", "Claude", "Gemini", "Copilot", "Perplexity"];
const server = await preview({ preview: { host: "127.0.0.1", port: 5196, strictPort: true } });
let browser;
let count = 0;
try {
  browser = await chromium.launch();
  for (const inventory of [tools, ...tools.map((name) => [name])]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 850 } });
    const failures = [];
    page.setDefaultTimeout(5000);
    page.on("pageerror", (err) => failures.push(err.message));
    page.on("request", (request) => {
      if (request.method() !== "GET" || !request.url().startsWith(server.resolvedUrls.local[0])) {
        failures.push("Unexpected request " + request.method());
      }
    });
    const click = (name) => page.getByRole("button", { name, exact: true }).click();
    await page.goto(server.resolvedUrls.local[0]);
    for (const name of inventory) await click(name);
    for (const [kind, description] of tasks) {
      const label = inventory.join(", ") + " / " + description;
      await page.locator("#task").fill(description);
      await click("Find my best match");
      await page.locator(".firstStep, .quickForm [role=alert]").first().waitFor();
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth), label);
      if (kind === "clarify" || kind === "private") {
        const message = await page.getByRole("alert").innerText();
        assert.match(message, kind === "private" ? /sensitive/ : /describe the result/, label);
        assert.equal(await page.locator(".starterPrompt").count(), 0, label);
      } else {
        assert.equal((await page.locator(".firstMeta span").innerText()).split(" · ").at(-1), kind, label);
        const heading = await page.locator(".firstStep h3").innerText();
        assert.ok(inventory.some((name) => heading.endsWith(name)), label + " -> " + heading);
        const prompt = await page.locator(".starterPrompt").innerText();
        assert.ok(prompt.includes(description), label);
        assert.equal(prompt.includes("Use web search"), kind === "research", label);
        await click("Task Router");
      }
      assert.deepEqual(failures, [], label);
      count++;
    }
    await page.close();
    console.log("PASS", inventory.join(", "), count + " cases so far");
  }
} finally {
  await browser?.close();
  await server.close();
}
