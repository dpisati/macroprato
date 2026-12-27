import { chromium } from "playwright";
import assert from "node:assert/strict";
import { demo } from "../src/plan.ts";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 768, 1512]) {
    const pt = width === 390 || width === 768;
    const p = await b.newPage({
      viewport: { width, height: 800 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(10000);
    await p.addInitScript(
      (d) => localStorage.setItem("plateplan.v1", JSON.stringify(d)),
      {
        profile: demo,
        pt,
        dark: width === 390 || width === 1512,
        calendar: {},
        swaps: {},
        favs: [],
      },
    );
    await p.goto(process.env.BASE_URL ?? "http://127.0.0.1:5184/");
    await p.click(".settings-link");
    const box = () => p.locator(".profile-dialog").boundingBox();
    await p.waitForSelector(".settings-profile");
    const before = await box();
    const columns = (selector) =>
      p.locator(selector).evaluateAll((xs) =>
        xs.map((e) => {
          const r = e.getBoundingClientRect();
          return [r.x, r.width, r.height];
        }),
      );
    assert.deepEqual(
      await columns(".appearance button"),
      await columns(".transfer-buttons button"),
    );
    const style = (selector) =>
      p.locator(selector).evaluate((e) => {
        const c = getComputedStyle(e);
        return [
          c.height,
          c.fontSize,
          c.fontWeight,
          c.padding,
          c.border,
          c.borderRadius,
          c.backgroundColor,
          c.backgroundImage,
          c.color,
        ];
      });
    const reference = await style("[name=language]");
    assert.equal(reference[0], "40px");
    for (const i of [1, 3, 2]) {
      await p.click("#tab-" + i);
      assert.deepEqual(await box(), before);
      if (i === 1) assert.deepEqual(await style("[name=diet]"), reference);
    }
    assert.deepEqual(await style("#health"), reference);
    const rows = p.locator("#panel-2 [data-slot=accordion-trigger]");
    assert.equal(await rows.count(), 4);
    await rows.first().click();
    assert.equal(await rows.first().getAttribute("aria-expanded"), "true");
    assert.deepEqual(await box(), before);
    assert.ok(
      await p
        .locator(".options-body")
        .evaluate((e) => e.scrollWidth <= e.clientWidth),
    );
    await p.click(".settings-profile");
    await p.waitForSelector(".nutrition-fields");
    console.log(width, pt ? "PT" : "EN", "OK");
    await p.close();
  }
} finally {
  await b.close();
}
