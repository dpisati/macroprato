import assert from "node:assert/strict";
import { chromium } from "playwright";
import { demo } from "../src/plan.ts";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 768, 1366]) {
    const pt = width === 320 || width === 1366;
    const p = await browser.newPage({
      viewport: { width, height: 830 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(6000);
    await p.addInitScript(
      (data) => localStorage.setItem("plateplan.v1", JSON.stringify(data)),
      {
        pt,
        dark: width === 390 || width === 768,
        calendar: {},
        profile: demo,
        favs: [],
      },
    );
    await p.goto(process.env.BASE_URL ?? "http://127.0.0.1:5184/");
    const read = async (el) =>
      el
        .locator("[data-nutrient]")
        .evaluateAll((nodes) =>
          Object.fromEntries(
            nodes.map((n) => [n.dataset.nutrient, n.innerText.trim()]),
          ),
        );
    for (const extra of [false, true]) {
      await p
        .locator(extra ? ".daily-card .add-extra" : ".daily-card .add")
        .first()
        .click();
      const options = p.locator(".dialog .meal-option");
      await options.first().waitFor();
      await p.evaluate(() => document.fonts.ready);
      if (!extra && process.env.CAPTURE)
        await p.screenshot({ path: "/tmp/addmeal" + width + ".png" });
      assert.ok(
        await options.evaluateAll((items) =>
          items.every(
            (item) =>
              item.querySelectorAll(".mini > span").length === 3 &&
              item.scrollWidth <= item.clientWidth + 1,
          ),
        ),
      );
      const option = options.nth(extra ? 2 : 0);
      const title = await option.locator("b").first().innerText();
      const before = await read(option);
      assert.match(before[0], /kcal/);
      await option.click();
      const added = p
        .locator(".daily-card .meal")
        .filter({ hasText: title })
        .last();
      await added.waitFor();
      assert.deepEqual(await read(added), before);
    }
    console.log(width, "regular and extra OK");
    await p.close();
  }
} finally {
  await browser.close();
}
