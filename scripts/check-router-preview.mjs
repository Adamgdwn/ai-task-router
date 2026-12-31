// Exercise the actual production bundle after one online visit. No provider, key or live site.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import workday from "../src/tests/guide/cases-workday.json" with { type: "json" };

const withJev = process.argv.includes("--jev");
const server = await preview({ preview: { host: "127.0.0.1", port: 5196, strictPort: true } });
let browser;
try {
  browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  const requests = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/api/classify", async (route) => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({ status: 503, json: null });
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator("#task").waitFor();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const option = page.getByRole("checkbox", { name: /TypeSafe Jev/ });
  const choose = (name) => page.getByRole("button", { name, exact: true }).click();
  assert.equal(await option.count(), withJev ? 1 : 0);
  if (withJev) {
    await choose("ChatGPT");
    await choose("Rewrite an email");
    await option.check();
    await page.locator("#privacy").selectOption("confidential");
    assert.ok(await option.isDisabled());
    assert.ok(!(await option.isChecked()));
    await page.locator("#privacy").selectOption("public");
    assert.ok(!(await option.isChecked()));
    await option.check();
    const description = await page.locator("#task").inputValue();
    await choose("Find my best match");
    await page.getByText(/Jev was unavailable/).waitFor();
    assert.deepEqual(requests, [{ description, sensitivity: "public", consent: true }]);
    console.log("PASS: consent reset, minimal request and local fallback on 503.");
  }
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await choose("ChatGPT");
  await choose("Rewrite an email");
  await choose("Find my best match");
  await page.getByRole("heading", { name: "Start with ChatGPT" }).waitFor();
  await page.getByText(/Matched in your browser/).waitFor();
  await page.getByText(/whole route at pay-per-use rates/).waitFor();
  const tips = page.locator(".promptTips");
  const prompt = await page.locator(".starterPrompt").innerText();
  assert.equal(await tips.getAttribute("open"), null);
  await tips.locator("summary").click();
  assert.deepEqual(await tips.locator("dt").allTextContents(),
    ["Role", "Background", "Job", "Why", "Reader", "Facts", "Limits", "Shape"]);
  assert.equal(await page.locator(".starterPrompt").innerText(), prompt);
  await page.setViewportSize({ width: 320, height: 800 });
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1));
  assert.equal(requests.length, withJev ? 1 : 0);
  await choose("Task Router");
  for (const group of Object.values(workday.areas)) {
    const [, topic] = group.choose.find(([expected]) => expected === "unclear");
    await page.locator("#task").fill(topic);
    await choose("Find my best match");
    await page.getByRole("button", { name: "Continue as written" }).waitFor();
    assert.equal(await page.locator(".starterPrompt").count(), 0);
    assert.equal(await page.locator("#task").inputValue(), topic);
  }
  assert.equal(requests.length, withJev ? 1 : 0);
  console.log("PASS: nine short topics prompt for clarification before routing.");
  assert.deepEqual(errors, []);
  console.log("PASS: first-visit offline reload and complete local recommendation.");
} finally {
  await browser?.close();
  await server.close();
}
