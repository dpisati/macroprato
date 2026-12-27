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
      (d) => {
        if (window === top && !localStorage.getItem("plateplan.v1"))
          localStorage.setItem("plateplan.v1", JSON.stringify(d));
      },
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
    const actions = await columns(".transfer-buttons button");
    assert.equal(actions.length, 2);
    assert.ok(Math.abs(actions[0][1] - actions[1][1]) < 1);
    assert.equal(await p.locator(".transfer-buttons button svg").count(), 2);
    assert.ok(await p.locator(".transfer-guide").isVisible());
    const more = p.locator(".transfer-more");
    if (await more.isVisible()) {
      assert.equal(await p.locator(".transfer-buttons").isVisible(), false);
      await more.click();
      await p.waitForSelector(".transfer-menu");
      assert.equal(
        await p.locator(".transfer-menu [role=menuitem]").count(),
        2,
      );
      await p.keyboard.press("Escape");
    } else if (width <= 760) {
      const label = await p.locator(".transfer-row h3").boundingBox();
      const row = await p.locator(".transfer-buttons").boundingBox();
      assert.ok(row.y - label.y - label.height >= 14);
    }
    const [profile] = await columns(".settings-profile");
    const [close] = await columns(".profile-dialog > .spread .ui-close");
    const gap = close[0] - profile[0] - profile[1];
    console.log("Header gap", gap);
    assert.ok(gap >= 12);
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
    assert.deepEqual(
      await columns(".language button"),
      await columns(".app-options .option-line:last-child button"),
    );
    const switches = await columns(".app-options [data-ui=segmented]");
    assert.equal(switches.length, 3);
    for (const rect of switches) assert.deepEqual(rect, switches[0]);
    const choice = p.locator(".language button");
    await choice.nth(+!pt).press("Space");
    await p.click(".identity-actions .cancel");
    await p.click(".settings-link");
    assert.equal(await choice.nth(+pt).getAttribute("aria-pressed"), "true");
    await choice.nth(+!pt).click();
    await p.click(".identity-actions [type=submit]");
    await p.waitForSelector(".settings-tabs", { state: "hidden" });
    await p.reload();
    await p.click(".settings-link");
    assert.equal(await choice.nth(+!pt).getAttribute("aria-pressed"), "true");
    await p.click("#tab-1");
    const reference = await style("[name=diet]");
    assert.equal(reference[0], "40px");
    for (const i of [1, 3, 2]) {
      await p.click("#tab-" + i);
      assert.deepEqual(await box(), before);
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
