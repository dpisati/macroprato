import { chooseOption } from "./choose.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [375, 812],
    [430, 932],
    [820, 1180],
    [320, 768],
    [1600, 960],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      isMobile: width < 1000,
      hasTouch: width < 600,
    });
    const setLang = async (lang) => {
      await p.locator(".settings-link").click();
      await p
        .getByRole("button", {
          name: lang.toLowerCase() === "pt" ? "Português" : "English",
          exact: true,
        })
        .click();
      await p.locator(".identity-actions button[type=submit]").click();
    };
    await p.goto(process.env.APP_URL || "http://127.0.0.1:5184");
    await p.getByRole("button", { name: "Skip", exact: true }).click();
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await p.locator(".date-select").waitFor();
    await p.locator(".settings-link").click();
    await p.locator("#tab-2").click();
    await chooseOption(p.locator("[data-ui=select][name=risk]"), "0");
    await p.locator(".identity-actions button[type=submit]").click();
    await p.locator(".myprofile").click();
    await p.locator(".nutrition-link").click();
    await chooseOption(p.locator("[data-ui=select][name=snacks]"), "3");
    await p.locator("button[type=submit]").click();
    await p.evaluate(() => document.fonts.ready);
    if (await p.locator(".add").count()) {
      await p.locator(".fill").click();
      await p.click('[data-fill="variety"]');
    }
    const measure = async (key) => {
      const result = await p.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ]);
      console.log(width, key, result);
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "/" + width + key + ".png",
        });
      assert.ok(result[0] <= width);
      if (width >= 1000) assert.equal(result[1], height);
    };
    const read = () =>
      p.evaluate(() =>
        [
          ".toolbar",
          ".view-switch",
          ".view-switch button:last-child",
          ".view-switch button:first-child",

          ".date-select",
          ".date-select svg",
        ].map((s) => {
          const r = document.querySelector(s).getBoundingClientRect();
          return [r.x, r.y, r.width, r.height];
        }),
      );
    const initial = await read();
    assert.ok(
      Math.abs(
        initial[1][1] + initial[1][3] / 2 - (initial[5][1] + initial[5][3] / 2),
      ) < 1,
    );
    assert.ok(
      await p
        .locator(".date-select")
        .evaluate((b) => b.scrollWidth <= b.clientWidth + 1),
    );

    assert.ok(initial.every((r) => r[2] > 0 && r[3] > 0));
    console.log("fixed boxes", initial);
    const selected = await p.locator(".days [aria-pressed=true]").innerText();
    for (const lang of ["EN", "PT"]) {
      await setLang(lang);
      await measure(lang + "day");
      for (const selector of [
        ".view-switch button:first-child",

        ".view-switch button:last-child",

        ".view-switch button:first-child",
        ".view-switch button:last-child",
      ]) {
        await p.locator(selector).click();
        assert.deepEqual(await read(), initial);
        await p.waitForTimeout(65);
        assert.deepEqual(await read(), initial);
        await p.waitForTimeout(105);
        assert.deepEqual(await read(), initial);
        if (selector.endsWith("last-child")) await measure(lang + "week");
      }
    }
    await setLang("EN");
    assert.equal(
      await p.locator(".days [aria-pressed=true]").innerText(),
      selected,
    );
    await p.close();
  }
} finally {
  await b.close();
}
