// Exercise the component with simulated website responses only. No access system or hosted API.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium, firefox, webkit } from "playwright";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

const kit = process.env.GUIDE_KIT;
const server = await createServer({
  configFile: false, envFile: false, plugins: [react(), kit && {
    name: "test-packed-guide", enforce: "pre",
    resolveId(id) {
      if (id === "./YourAiGuide") return resolve(kit, "client.js");
    },
  }], logLevel: "error",
  server: { host: "127.0.0.1", port: 5197, strictPort: true, hmr: false },
});
await server.listen();
const origin = new URL(server.resolvedUrls.local[0]).origin;
const engines = [[chromium, 320], [firefox, 1280]];
if (process.env.GUIDE_WEBKIT) engines.push([webkit, 390]);
try {
  for (const [engine, width] of engines) {
    const browser = await engine.launch(engine === webkit ? { executablePath: process.env.GUIDE_WEBKIT } : {});
    try {
      const page = await browser.newPage({ viewport: { width, height: 920 } });
      page.setDefaultTimeout(8000);
      const posts = [], unexpected = [], errors = [];
      let status = 200;
      let prepared;
      let release;
      const samples = { choose: "planning", prompt: "audience", safety: "authorization", stuck: "example" };
      page.on("pageerror", e => errors.push(e.message.slice(0,100)));
      await page.route("**/*", async route => {
        const request = route.request(), url = new URL(request.url());
        if (url.origin !== origin) { unexpected.push(url.origin); return route.abort(); }
        if (request.method() === "GET") return route.continue();
        if (url.pathname !== "/api/ai-guide/v1/check" || request.method() !== "POST") {
          unexpected.push(url.pathname); return route.abort();
        }
        const body = request.postDataJSON();
        posts.push(body);
        if (status === 202) await new Promise(resolve => { release = resolve; });
        if (prepared && body.kind === "stuck") return route.fulfill({ json: { version: 1, kind: "stuck", ...prepared } });
        if (samples[body.kind] === "unclear") return route.fulfill({ json: { version: 1, kind: body.kind, status: "unclear" } });
        if (status !== 200) return route.fulfill({ status, headers: { "Retry-After": "120" }, json: { version: 1, error: "limit" } });
        return route.fulfill({ json: {
          version: 1, kind: body.kind, status: "ok", label: samples[body.kind],
          ...(body.kind === "choose" ? { current: false, citations: false } : {}),
        } });
      });
      const click = name => page.getByRole("button", { name, exact: true }).click();
      const field = page.getByRole("textbox");
      const menu = page.getByRole("combobox");
      const consent = page.getByRole("checkbox");
      const hint = page.locator(".guideHint");
      const checklist = page.locator(".guidePractice");
      const checkPractice = async () => {
        const before = posts.length;
        assert.deepEqual(await checklist.locator(".guideParts button").allTextContents(),
          ["Role", "Background", "Job", "Why", "Reader", "Facts", "Limits", "Shape"]);
        await click("Reader");
        await checklist.getByText("Who will read it?").waitFor();
        assert.equal(posts.length, before);
        await noOverflow();
      };
      const noOverflow = async () => assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1));
      const go = async () => {
        await page.goto(origin + "/src/tests/guide/index.html");
        if (kit) {
          await page.addStyleTag({ path: resolve(kit, "guide.css") });
          assert(await page.evaluate(() => performance.getEntriesByType("resource")
            .some(r => new URL(r.name).pathname.endsWith("/client.js") && !r.name.includes("vite/"))));
        }
        await field.waitFor();
      };
      await go();
      await field.fill("Plan a fictional garden fair.");
      assert.equal(await consent.count(), 0);
      await click("Show a general tip");
      await hint.waitFor();
      await hint.getByText(/Nothing was sent/).waitFor();
      assert.equal(posts.length, 0);
      await click("Grant fixture");
      assert.equal(await field.inputValue(), "");
      const nextLesson = page.getByRole("link", { name: /What should I do next/ });
      assert.equal(await nextLesson.getAttribute("href"), "/learn/work/marketing/reviewing-outputs");
      assert.equal(await menu.locator("option").count(), 4);
      await page.getByRole("textbox", { name: "What do you need to make?", exact: true }).waitFor();
      assert.equal(await field.getAttribute("maxlength"), "600");
      await menu.selectOption("prompt");
      assert.equal(await field.getAttribute("maxlength"), "1200");
      await field.fill("Draft a job posting for an employee who runs the front desk.");
      await consent.check();
      await field.fill("Employee number 4193, phone 555-0101");
      assert.equal(await consent.count(), 0);
      await field.fill("Give me the answer to step three.");
      assert.equal(await page.locator(".aiGuide button").count(), 0);
      assert.equal(await checklist.count(), 0);
      const longer = "Use only these fictional examples. ".repeat(25);
      await field.fill(longer);
      await consent.check();
      await menu.selectOption("choose");
      assert.equal(await field.inputValue(), longer);
      assert.equal(await consent.count(), 0);
      await menu.selectOption("prompt");
      assert.equal(await consent.isChecked(), false);
      assert.equal(posts.length, 0);
      await field.fill("Write about a fictional fair.");
      for (const fragment of ["40 days", "course", "whether you got an answer", "scrambled one-time key", "13 months", "outside Canada"]) {
        assert((await page.locator(".guideNotice").innerText()).includes(fragment));
      }
      await page.getByRole("checkbox", { name: /TypeSafe, an outside AI service, for this one check/ }).waitFor();
      await click("Check on this device");
      await hint.getByText(/Nothing was sent/).waitFor();
      await checkPractice();
      assert.equal(posts.length, 0);
      await consent.check();
      await field.fill("Write about a fictional garden.");
      assert.equal(await consent.isChecked(), false);
      await consent.check();
      await click("Check it");
      await hint.getByText(/Who will read/).waitFor();
      assert.equal(await hint.locator("strong").innerText(), "Reader");
      await checkPractice();
      await click("Edit my prompt");
      assert(await field.evaluate(el => el === document.activeElement));
      assert.equal(await field.inputValue(), "Write about a fictional garden.");
      assert.equal(await consent.isChecked(), false);
      assert.deepEqual(posts[0], { version: 1, kind: "prompt", description: "Write about a fictional garden.", consent: true,
        context: { track: "work-marketing", lesson: "first-prompts" }, sensitivity: "public" });
      await field.fill(longer);
      await consent.check();
      await click("Check it");
      await hint.getByText(/Who will read/).waitFor();
      assert.equal(posts[1].description, longer.trim());
      await field.fill("Write about a fictional garden.");
      for (const [key, pattern] of [["safety", /permission/], ["stuck", /worked example/]]) {
        await menu.selectOption(key);
        await page.getByRole("textbox", { name: key === "safety" ? "What are you about to do?" : "What are you stuck on?", exact: true }).waitFor();
        await consent.check();
        await click("Check it");
        await hint.getByText(pattern).waitFor();
        if (key === "safety") await page.getByText(/never grants permission/).waitFor();
        else assert((await hint.locator("a").getAttribute("href")) === "/learn/work/marketing/what-ai-can-do");
        await noOverflow();
      }
      await consent.check();
      await click("Lesson fixture");
      assert.equal(await menu.inputValue(), "prompt");
      await page.getByRole("textbox", { name: "Your practice prompt", exact: true }).waitFor();
      assert.equal(await field.inputValue(), "");
      assert.equal(await consent.count(), 0);
      assert.equal(posts.length, 4);
      await field.fill("JOB: Write a notice.\nREADER: ___\nSHAPE: A single line.");
      assert.equal(await consent.count(), 0);
      await click("Check on this device");
      await hint.getByText(/Reader line still needs/).waitFor();
      await click("Work on Reader");
      await page.waitForFunction(() => document.activeElement?.tagName === "TEXTAREA");
      await page.keyboard.insertText("Event volunteers");
      assert.equal(await field.inputValue(), "JOB: Write a notice.\nREADER: Event volunteers\nSHAPE: A single line.");
      assert.equal(await consent.isChecked(), false);
      await consent.check();
      await click("Pilot fixture");
      assert.equal(await field.inputValue(), "");
      await field.fill("Draft a one-page handover.");
      assert.equal(await consent.count(), 0);
      await click("Check on this device");
      await checkPractice();
      await click("Work on Reader");
      await page.waitForFunction(() => document.activeElement?.tagName === "TEXTAREA");
      assert.equal(await field.inputValue(), "Draft a one-page handover.\n\nREADER: ");
      assert.equal(posts.length, 4);
      await menu.selectOption("stuck");
      await field.fill("Where do I start with this fictional example?");
      await consent.waitFor();
      await click("Pilot fixture");
      samples.prompt = "context";
      await field.fill("Write an explanation of a changed timetable.");
      await consent.check();
      await click("Check it");
      await hint.getByText(/One detail to clarify/).waitFor();
      assert.equal(await checklist.locator('[aria-pressed="true"]').count(), 0);
      await checkPractice();
      samples.prompt = "unclear";
      await field.fill("I want to try a new example.");
      await consent.check();
      await click("Check it");
      await hint.getByText(/unsure/).waitFor();
      await checkPractice();
      samples.prompt = "audience";
      await menu.selectOption("stuck");
      assert.equal(await checklist.count(), 0);
      await field.fill("I need help to answer the vacation questions.");
      await consent.check();
      await click("Check it");
      await hint.getByText(/Compare the two poster titles/).waitFor();
      assert(!/worked example/.test(await hint.innerText()));
      assert.equal(await hint.locator("a").count(), 1);
      assert(!JSON.stringify(posts).includes("poster titles"));
      assert(!await page.evaluate(() => [localStorage, sessionStorage].some(s => JSON.stringify(s).includes("vacation questions"))));
      await noOverflow();
      for (const [label, expected] of [["first_step", /first action/], ["unclear", /general tip/]]) {
        samples.stuck = label;
        await consent.check();
        await click("Check it");
        await hint.getByText(expected).waitFor();
        assert.equal(await hint.locator("a").count(), label === "unclear" ? 0 : 1);
      }
      samples.stuck = "example";
      await click("Prepared fixture");
      assert.equal(await menu.inputValue(), "stuck");
      await field.fill("Where do I begin with this example?");
      await page.getByRole("checkbox", { name: /with our list of questions for this lesson/ }).waitFor();
      const pick = async reply => {
        prepared = reply;
        await consent.check();
        await click("Check it");
        await hint.waitFor();
        assert.equal(await consent.isChecked(), false);
        await noOverflow();
      };
      await pick({ status: "ok", answer: "a7" });
      assert.equal(await hint.locator("strong").innerText(), "Where do I start?");
      assert.equal(await hint.locator("p").innerText(), "Read the first note.");
      assert.equal(await hint.locator("a").count(), 0);
      assert.deepEqual(posts.at(-1), { version: 1, kind: "stuck", consent: true, sensitivity: "public",
        description: "Where do I begin with this example?", context: { track: "work-marketing", lesson: "first-prompts" } });
      await pick({ status: "near", answers: ["page-length", "a7"] });
      assert.equal(await hint.locator("strong").innerText(), "Is it one of these?");
      assert.deepEqual(await hint.locator("summary").allTextContents(), ["How long can it be?", "Where do I start?"]);
      assert.equal(await hint.locator("details[open]").count(), 0);
      assert(!/word limit|first note/.test(await hint.innerText()));
      const prior = posts.length;
      await hint.locator("summary").first().press("Enter");
      await hint.getByText("Look for the word limit.").waitFor();
      assert(!/first note/.test(await hint.innerText()));
      assert.equal(posts.length, prior);
      assert.equal(await page.locator("#lookups").innerText(), "a7,page-length,a7");
      await pick({ status: "near", answers: ["a7"] });
      assert.equal(await hint.locator("summary").count(), 1);
      assert.equal(await hint.locator("details[open]").count(), 0);
      await pick({ status: "ok", answer: "plain" });
      assert.equal(await hint.locator("strong").innerText(), "This lesson’s hint");
      await pick({ status: "ok", answer: "missing" });
      await hint.getByText(/None of our answers/).waitFor();
      await pick({ status: "unclear" });
      assert.equal(await hint.innerText(), "None of our answers fits that. Try other words.");
      assert.equal(await page.locator("#lookups").innerText(), "a7,page-length,a7,a7,plain,missing");
      await pick({ status: "ok", answer: "a7", text: "unapproved prose" });
      assert(!/unapproved|None of our answers/.test(await hint.innerText()));
      await hint.getByText(/couldn’t finish/).waitFor();
      for (const key of ["choose", "safety"]) {
        await menu.selectOption(key);
        await page.getByRole("checkbox", { name: /Send only the text above/ }).waitFor();
      }
      assert(!/word limit|Read the first note|page-length|Where do I start\?/.test(JSON.stringify(posts)));
      prepared = undefined;
      await click("Prepared fixture");
      await click("Lesson fixture");
      assert.equal(await menu.inputValue(), "choose");
      assert.equal(await page.getByRole("link", { name: "Back to your lesson" }).getAttribute("href"), "/learn/work/marketing/first-prompts");
      await click("Untrusted link fixture");
      assert.equal(await page.locator(".aiGuide a").count(), 0);
      await field.fill("Tell me how to start.");
      await menu.selectOption("stuck");
      await consent.check();
      await click("Check it");
      await hint.waitFor();
      assert.equal(await page.locator(".aiGuide a").count(), 0);
      await field.fill("My confidential salary report");
      assert.equal(await consent.count(), 0);
      await field.fill("Give me my graded assignment answers.");
      assert.equal(await consent.count(), 0);
      assert.equal(await page.locator(".aiGuide button").count(), 0);
      await click("Assessment fixture");
      assert.equal(await field.count(), 0);
      await click("Grant fixture");
      await field.fill("Plan a fictional festival.");
      for (const [code, message] of [[401, /current course access/], [403, /current course access/], [429, /2 min/], [503, /general tip/]]) {
        status = code;
        await consent.check();
        await click("Check it");
        await hint.getByText(message).waitFor();
        await noOverflow();
      }
      const beforeOffline = posts.length;
      await page.context().setOffline(true);
      await page.waitForFunction(() => !navigator.onLine);
      await consent.check();
      await click("Check it");
      await hint.getByText(/offline/).waitFor();
      assert.equal(posts.length, beforeOffline);
      await page.context().setOffline(false);
      await page.waitForFunction(() => navigator.onLine);
      status = 202;
      await consent.check();
      await click("Check it");
      await page.getByText("Checking…").waitFor();
      for(let i = 0; !release && i < 25; i++) await page.waitForTimeout(40);
      assert(release);
      await click("Revoke fixture");
      status = 200;
      release();
      await page.waitForTimeout(100);
      assert.equal(await hint.count(), 0);
      assert.equal(await field.inputValue(), "");
      const count = posts.length;
      await click("Grant fixture");
      await click("Private fixture");
      await field.fill("A harmless example.");
      assert.equal(await consent.count(), 0);
      await go();
      await click("Grant fixture");
      await click("Source fixture");
      await field.fill("A harmless example.");
      assert.equal(await consent.count(), 0);
      assert.equal(posts.length, count);
      await go();
      await click("Grant fixture");
      await field.fill("Organize my first fictional garden fair.");
      await consent.check();
      await click("Check it");
      await hint.getByText(/dependencies/).waitFor();
      await click("Match my tools locally");
      await page.getByRole("heading", { name: "Start with ChatGPT" }).waitFor();
      await page.getByRole("button", { name: "Copy first prompt" }).waitFor();
      assert.deepEqual(errors, []);
      assert.deepEqual(unexpected, []);
      console.log("PASS", engine.name(), width, "free, 4 remote modes + local next lesson, revocation, quota, offline fallback, stale request, assessment, links, privacy, actual local free-tool result");
    } finally { await browser.close(); }
  }
} finally {
  const closing = server.close();
  server.httpServer?.closeAllConnections();
  await closing;
}
