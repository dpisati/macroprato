import { chromium } from "playwright";
import { demo } from "../src/plan.ts";
import { editMeal, emptyDay, dateKey } from "../src/calendar.ts";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [320, 390, 768, 1024, 1366].map(async (width) => {
      const p = await b.newPage({
        viewport: { width, height: 850 },
        isMobile: width < 760,
        hasTouch: width < 760,
      });
      const profile = { ...demo, count: 3 },
        key = dateKey(new Date());
      const empty = emptyDay(profile);
      const full = [47, 48, 49].reduce(
        (day, id, i) => editMeal(day, i * 2, id),
        empty,
      );
      await p.addInitScript(
        (data) => (localStorage["plateplan.v1"] ??= JSON.stringify(data)),
        {
          pt: width === 320 || width === 768,
          profile,
          calendar: { [key]: empty },
        },
      );
      await p.goto(process.env.APP_URL || "http://127.0.0.1:5184/");
      const measure = async () => {
        await p.waitForSelector(".daily-card article");
        await p.evaluate(() => document.fonts.ready);
        return p.evaluate(() =>
          [...document.querySelectorAll(".daily-card article, .summary")].map(
            (el) => {
              let r = el.getBoundingClientRect();
              return [
                r.top + scrollY,
                r.height,
                el.querySelector("button")?.getBoundingClientRect().height,
                el.querySelector(".total-switch")?.getBoundingClientRect().top -
                  r.top || 0,
              ];
            },
          ),
        );
      };
      const before = await measure();
      await p.evaluate(
        ({ key, full }) => {
          let data = JSON.parse(localStorage["plateplan.v1"]);
          data.calendar[key] = full;
          localStorage["plateplan.v1"] = JSON.stringify(data);
        },
        { key, full },
      );
      await p.reload();
      await p.waitForSelector(".dish-title");
      const after = await measure();
      const gaps = await p.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect();
        const actions = box(".adjustments"),
          burn = box(".burn"),
          goal = box(".summary-goal");
        return [
          actions.top - box(".macro.color2 .track").bottom,
          burn.top - actions.bottom,
          goal.top - burn.bottom,
          box(".burn span").top - burn.top - 1,
          box(".summary-goal span").top - goal.top - 1,
        ];
      });
      console.log(width, gaps);
      assert.ok(gaps.every((v) => Math.abs(v - 16) < 1));
      if (process.env.PREVIEW)
        await p
          .locator(".summary")
          .screenshot({
            path: process.env.PREVIEW + "/summary" + width + ".png",
          });
      console.log(width, JSON.stringify(before), JSON.stringify(after));
      assert.deepEqual(
        after.map((r) => r[0]),
        before.map((r) => r[0]),
      );
      assert.deepEqual(
        after.slice(1).map((r) => r[1]),
        before.slice(1).map((r) => r[1]),
      );
      assert.ok(after[0][3] >= 20);
      assert.equal(await p.locator(".summary .summary-goal").count(), 1);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "/slots" + width + ".png",
        });
      await p.locator(".total-switch button").last().click();
      assert.ok(await p.locator(".summary .summary-goal").isVisible());
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "/green" + width + ".png",
          fullPage: true,
        });
      await p.locator(".summary-goal").click();
      await p.waitForSelector(".nutrition-fields");
      await p.close();
    }),
  );
} finally {
  await b.close();
}
