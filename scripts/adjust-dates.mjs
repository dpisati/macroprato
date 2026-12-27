import { chromium } from "playwright";
import assert from "node:assert/strict";
import { demo } from "../src/plan.ts";
import { dateKey, offsetDate, editMeal, emptyDay } from "../src/calendar.ts";
const browser = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [false, true].map(async (pt) => {
      const p = await browser.newPage({
        viewport: { width: pt ? 360 : 1366, height: 800 },
        isMobile: pt,
        hasTouch: pt,
        timezoneId: pt ? "America/Sao_Paulo" : "Pacific/Auckland",
      });
      p.setDefaultTimeout(7000);
      const now = new Date(
        (await p.evaluate(() => new Date().toLocaleDateString("sv-SE"))) +
          "T12:00:00",
      );
      const profile = { ...demo, count: 3 };
      const day = editMeal(editMeal(emptyDay(profile), 0, 47), 2, 48);
      day.meals[0].eaten = true;
      const calendar = Object.fromEntries(
        [0, 7, -7].map((n) => [dateKey(offsetDate(now, n)), day]),
      );
      await p.addInitScript(
        (data) => {
          if (!localStorage["plateplan.v1"])
            localStorage["plateplan.v1"] = JSON.stringify(data);
        },
        { profile, pt, calendar },
      );
      await p.goto(process.env.APP_URL || "http://127.0.0.1:5184/");
      const click = (s) => p.locator(s).first().click();
      const read = () =>
        p.evaluate(() => JSON.parse(localStorage["plateplan.v1"]).calendar);
      for (const delta of [0, -7, 7]) {
        const key = dateKey(offsetDate(now, delta));
        if (delta) {
          await click(".today");
          await click(".date-select");
          await click(delta < 0 ? ".prev-week" : ".next-week");
        }
        await p.waitForSelector('.date-select[aria-label$="' + key + '"]');
        for (const snack of [false, true]) {
          const before = await read();
          await click(
            snack
              ? ".adjustments button:last-child"
              : ".adjustments button:first-child",
          );
          await p.waitForSelector('time[datetime="' + key + '"]');
          if (snack) await click(".snack-option");
          const trigger = p
            .locator(".balance [data-slot=accordion-trigger]")
            .first();
          await trigger.press("Enter");
          assert.equal(await trigger.getAttribute("aria-expanded"), "true");
          await trigger.press("Space");
          assert.equal(await trigger.getAttribute("aria-expanded"), "false");
          await click(".balance [data-ui=dialog-actions] button:last-child");
          await p.locator(".balance").waitFor({ state: "hidden" });
          const after = await read();
          assert.notDeepEqual(after[key].meals, before[key].meals);
          assert.deepEqual(after[key].meals[0], day.meals[0]);
          if (snack)
            assert.equal(after[key].meals.filter((m) => m.id >= 0).length, 3);
          assert.deepEqual(after, { ...before, [key]: after[key] });
          await p.reload();
          await p.waitForSelector('.date-select[aria-label$="' + key + '"]');
          assert.deepEqual(await read(), after);
          console.log(pt ? "PT" : "EN", key, snack ? "snack" : "macros", "OK");
        }
      }
      await p.close();
    }),
  );
} finally {
  await browser.close();
}
