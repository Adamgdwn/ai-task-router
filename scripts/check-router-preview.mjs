// Exercise the actual production bundle after one online visit. No provider, key or live site.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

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
  assert.equal(requests.length, withJev ? 1 : 0);
  assert.deepEqual(errors, []);
  console.log("PASS: first-visit offline reload and complete local recommendation.");
} finally {
  await browser?.close();
  await server.close();
}
