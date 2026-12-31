// Exercise the component with simulated website responses only. No access system or hosted API.
import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

const server = await createServer({
  configFile: false, envFile: false, plugins: [react()], logLevel: "error",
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
      let release;
      const samples = { choose: "planning", prompt: "audience", safety: "authorization", stuck: "example", next: "compare" };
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
      const noOverflow = async () => assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1));
      const go = async () => {
        await page.goto(origin + "/src/tests/guide/index.html");
        await field.waitFor();
      };
      await go();
      await field.fill("Plan a fictional garden fair.");
      assert.equal(await consent.count(), 0);
      await click("Show a local tip");
      await hint.waitFor();
      assert.equal(posts.length, 0);
      await click("Grant fixture");
      assert.equal(await field.inputValue(), "");
      await menu.selectOption("prompt");
      await field.fill("Write about a fictional fair.");
      await consent.check();
      await field.fill("Write about a fictional garden.");
      assert.equal(await consent.isChecked(), false);
      await consent.check();
      await click("Check with Jev");
      await hint.getByText(/Who will read/).waitFor();
      assert.equal(await consent.isChecked(), false);
      assert.deepEqual(posts[0], { version: 1, kind: "prompt", description: "Write about a fictional garden.", consent: true,
        context: { track: "work-marketing", lesson: "practice-brief" }, sensitivity: "public" });
      for (const [key, pattern] of [["safety", /permission/], ["stuck", /worked example/], ["next", /two prompts/]]) {
        await menu.selectOption(key);
        await consent.check();
        await click("Check with Jev");
        await hint.getByText(pattern).waitFor();
        if (key === "safety") await page.getByText(/never grants permission/).waitFor();
        else assert((await hint.locator("a").getAttribute("href")).startsWith("/courses/fiction/"));
        await noOverflow();
      }
      assert.equal(await page.getByRole("link", { name: "Return to your course" }).getAttribute("href"), "/learn/work/marketing/practice-brief");
      await click("Untrusted link fixture");
      assert.equal(await page.locator(".aiGuide a").count(), 0);
      await field.fill("Tell me how to start.");
      await menu.selectOption("stuck");
      await consent.check();
      await click("Check with Jev");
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
      for (const [code, message] of [[403, /current course access/], [429, /2 min/], [503, /local step/]]) {
        status = code;
        await consent.check();
        await click("Check with Jev");
        await hint.getByText(message).waitFor();
        await noOverflow();
      }
      const beforeOffline = posts.length;
      await page.context().setOffline(true);
      await page.waitForFunction(() => !navigator.onLine);
      await consent.check();
      await click("Check with Jev");
      await hint.getByText(/offline/).waitFor();
      assert.equal(posts.length, beforeOffline);
      await page.context().setOffline(false);
      await page.waitForFunction(() => navigator.onLine);
      status = 202;
      await consent.check();
      await click("Check with Jev");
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
      await click("Check with Jev");
      await hint.getByText(/dependencies/).waitFor();
      await click("Match my tools locally");
      await page.getByRole("heading", { name: "Start with ChatGPT" }).waitFor();
      await page.getByRole("button", { name: "Copy first prompt" }).waitFor();
      assert.deepEqual(errors, []);
      assert.deepEqual(unexpected, []);
      console.log("PASS", engine.name(), width, "free, 5 modes, revocation, quota, offline fallback, stale request, assessment, links, privacy, actual local free-tool result");
    } finally { await browser.close(); }
  }
} finally { await server.close(); }
