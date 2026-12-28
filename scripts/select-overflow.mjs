import { chromium } from "playwright";
import assert from "node:assert/strict";
import { demo } from "../src/plan.ts";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height] of [
    [1440, 900],
    [1440, 1290],
    [1280, 600],
    [1024, 768],
    [390, 844],
    [320, 490],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 500,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(5000);
    await page.addInitScript((profile) => {
      if (window === top)
        localStorage.setItem(
          "plateplan.v1",
          JSON.stringify({
            profile,
            pt: true,
            calendar: {},
            favs: [],
            swaps: {},
          }),
        );
    }, demo);
    await page.goto(process.env.BASE_URL || "http://127.0.0.1:5184", {
      timeout: 30000,
    });
    let count = 0;
    async function check(selector, choose = false) {
      const triggers = page.locator(selector);
      await triggers.first().waitFor();
      for (const trigger of await triggers.all()) {
        if (!(await trigger.isVisible()) || (await trigger.isDisabled()))
          continue;
        await trigger.scrollIntoViewIfNeeded();
        await trigger.click();
        const menu = page.locator(".multi-options:visible");
        await menu.waitFor();
        await page.waitForTimeout(100);
        const option = menu
          .locator("[role^=menuitem]:not([data-disabled])")
          .last();
        await option.scrollIntoViewIfNeeded();
        const info = await menu.evaluate((el) => {
          let r = el.getBoundingClientRect();
          return [
            !el.closest("[role=dialog]"),
            r.x >= 0,
            r.y >= 0,
            r.right <= innerWidth + 1,
            r.bottom <= innerHeight + 1,
          ];
        });
        assert.ok(
          info.every(Boolean),
          JSON.stringify([width, selector, info, await menu.boundingBox()]),
        );
        await option.click({ trial: true });
        if (choose) {
          const value = await option.getAttribute("data-value");
          await option.click();
          assert.equal(await trigger.getAttribute("value"), value);
        } else await page.keyboard.press("Escape");
        await menu.waitFor({ state: "hidden" });
        count++;
      }
    }
    await page.click(".myprofile");
    await page.click(".nutrition-link");
    await check(".nutrition-fields [data-ui=select]:not(#nutrition-protein)");
    await check("#nutrition-protein", true);
    await page.keyboard.press("Escape");
    await page.waitForSelector(".settings-link");
    await page.click(".settings-link");
    for (const tab of [2, 1]) {
      await page.click("#tab-" + tab);
      await check("#panel-" + tab + " [data-ui=select]");
    }
    await page.keyboard.press("Escape");
    await page.click("nav button:nth-child(2)");
    await page.click(".create-trigger");
    await page.fill(".composer input[type=search]", "banana");
    await page.click(".food-results button");
    await check(".chosen-foods [data-ui=select]");
    console.log(width, count, "menus OK");
    await page.close();
  }
} finally {
  await browser.close();
}
