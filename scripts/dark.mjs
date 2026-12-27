import { chromium } from "playwright";
import { demo } from "../src/plan.ts";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [320, 390, 1366].map(async (width) => {
      const p = await b.newPage({
        viewport: { width, height: 820 },
        isMobile: width < 760,
        hasTouch: width < 760,
      });
      p.setDefaultTimeout(6000);
      await p.addInitScript(
        (data) => (localStorage["plateplan.v1"] ??= JSON.stringify(data)),
        { pt: width === 320, profile: demo, calendar: {} },
      );
      await p.goto(process.env.APP_URL || "http://127.0.0.1:5184/");
      const click = (s) => p.locator(s).first().click();
      const shot = async (name) => {
        await p.waitForTimeout(290);
        if (process.env.PREVIEW)
          await p.screenshot({
            path: process.env.PREVIEW + "/dark" + name + width + ".png",
          });
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      };
      const mode = (m) => p.waitForSelector("html[data-theme=" + m + "]");
      const gear = () => click(".settings-link");
      const save = () => click(".identity-actions [type=submit]");
      const dark = () => click(".appearance button:nth-child(2)");
      await mode("light");
      await gear();
      await dark();
      await mode("dark");
      await shot("gear");
      await p.keyboard.press("Escape");
      await mode("light");
      await gear();
      await dark();
      await save();
      await mode("dark");
      await p.reload();
      await mode("dark");
      {
        await click(".fill");
        await p.click('[data-fill="variety"]');
      }
      await p.waitForSelector(".meal");
      await shot("day");
      await click(".view-switch button");
      await shot("week");
      await click("nav button:nth-child(2)");
      await shot("recipes");
      await click(".filter-toggle");
      await shot("filters");
      await p.keyboard.press("Escape");
      await click("nav button:nth-child(4)");
      await shot("tools");
      await p.locator(".prep-period [data-slot=accordion-trigger]").click();
      const contrast = await p.locator(".full-week").evaluate((el) => {
        const css = getComputedStyle(el);
        function luminance(rgb) {
          const [r, g, b] = rgb
            .match(/[0-9]+/g)
            .map((n) => Number(n) / 255)
            .map((v) =>
              v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
            );
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        }
        return (
          (luminance(css.color) + 0.05) /
          (luminance(css.backgroundColor) + 0.05)
        );
      });
      console.log(width, "Full week contrast", contrast);
      assert.ok(contrast >= 4.5);
      await click(".prep .subnav button:first-child");
      await shot("cart");
      await gear();
      await click(".appearance button:first-child");
      await save();
      await p.reload();
      await mode("light");
      console.log(width, "OK");
      await p.close();
    }),
  );
} finally {
  await b.close();
}
