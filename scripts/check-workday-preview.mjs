// Simulate clipboard writes so testing never touches a person's real clipboard.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const url = pathToFileURL(resolve("build/workday/index.html")).href;
const browser = await chromium.launch();
try {
  for (const width of [1280, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 880 }, offline: true });
    page.setDefaultTimeout(3000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", req => { if (req.url() !== url) errors.push("Unexpected request"); });
    await page.addInitScript(() => {
      window.copies = [];
      Object.defineProperty(navigator, "clipboard", { value: { writeText(text) { window.copies.push(text); } } });
    });
    await page.goto(url);
    const field = page.getByRole("textbox");
    const click = name => page.getByRole("button", { name, exact: true }).click();
    const copy = page.getByRole("button", { name: "Copy my brief" });
    const noOverflow = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await field.waitFor();
    await noOverflow();
    assert(await page.locator("img").evaluate(img => img.naturalWidth > 0));
    if (process.env.WORKDAY_SCREENSHOTS) await page.screenshot({
      path: resolve(process.env.WORKDAY_SCREENSHOTS, "workday-" + width + ".png"), fullPage: true,
    });
    const original = await field.inputValue();
    await click("Work on Facts");
    await page.waitForFunction(() => document.activeElement.tagName === "TEXTAREA");
    await page.keyboard.insertText("One hour before lunch.");
    assert((await field.inputValue()).includes("FACTS: One hour before lunch.\nLIMITS:"));
    for (const name of ["Compare options", "Write a follow-up", "Plan my day"]) {
      await click(name);
      await noOverflow();
      assert(await copy.isEnabled());
      await copy.click();
      assert.equal(await page.evaluate(() => window.copies.at(-1)), await field.inputValue());
    }
    assert((await field.inputValue()).includes("One hour before lunch."));
    await field.fill("JOB: ___\nFACTS: Only this example.");
    assert(await copy.isDisabled());
    await click("Work on Job");
    await page.waitForFunction(() => document.activeElement.tagName === "TEXTAREA");
    await page.keyboard.insertText("Draft.");
    assert.equal(await field.inputValue(), "JOB: Draft.\nFACTS: Only this example.");
    await page.evaluate(() => { navigator.clipboard.writeText = () => { throw Error("Simulated denial"); }; });
    await copy.click();
    await page.getByText(/Copy command/).waitFor();
    assert(await field.evaluate(el => el.selectionStart === 0 && el.selectionEnd === el.value.length));
    await field.fill("Sample phone 555-0101");
    assert(await copy.isDisabled());
    assert.equal(await page.evaluate(() => window.copies.length), 3);
    await click("Clear brief");
    assert.equal(await field.inputValue(), "");
    assert(await copy.isDisabled());
    await field.fill("A temporary fictional draft.");
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    await page.reload();
    assert.equal(await field.inputValue(), original);
    assert.deepEqual(errors, []);
    console.log("PASS", width, "offline, layout, artwork, all routines, focused revision, copy and denial, privacy and reset");
    await page.close();
  }
} finally { await browser.close(); }
