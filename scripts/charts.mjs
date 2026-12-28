import { chooseOption } from "./choose.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [320, 375, 390, 430].map(async (width) => {
      const p = await browser.newPage({
        viewport: { width, height: 810 },
        isMobile: true,
        hasTouch: true,
      });
      await p.goto(process.env.APP_URL || "http://127.0.0.1:5184");
      await p.getByRole("button", { name: "Skip", exact: true }).click();
      await p.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await p.locator(".date-select").waitFor();
      const click = async (selector) => p.locator(selector).first().click();
      await click(".settings-link");
      await p.locator("#tab-2").click();
      await chooseOption(p.locator("[data-ui=select][name=risk]"), "0");
      await click(".identity-actions [type=submit]");
      await click(".myprofile");
      await click(".nutrition-link");
      await p.locator("input[name=weight]").fill("78");
      await click("button[type=submit]");
      if (await p.locator(".daily-card .add").count()) {
        await click(".fill");
        await p.click('[data-fill="variety"]');
      }
      for (const lang of ["en", "pt"]) {
        if (lang === "pt") {
          await click(".settings-link");
          await p.getByRole("button", {name:"Português",exact:true}).click();
          await click(".identity-actions [type=submit]");
        }
        const read = async (eaten = false) => {
          const result = await p.evaluate((eaten) => {
            const key = document
              .querySelector(".date-select")
              .ariaLabel.split(" · ")[1];
            const { target, meals } = JSON.parse(
              localStorage.getItem("plateplan.v1"),
            ).calendar[key];
            const totals = target.map((_, i) =>
              meals
                .filter((m) => !eaten || m.eaten)
                .reduce((a, m) => a + m.total[i], 0),
            );
            const expected = totals.map((v, i) =>
              Math.round((v / target[i]) * 100),
            );
            const num = (selector) =>
              [...document.querySelectorAll(selector)].map((n) =>
                Number(n.textContent.replace(/\D/g, "")),
              );
            const bars = [...document.querySelectorAll(".track")].map((t) =>
              Math.round(
                (t.firstElementChild.offsetWidth / t.offsetWidth) * 100,
              ),
            );
            const rows = [
              ...document.querySelectorAll(".energy,.macro,.burn"),
            ].map((n) => n.getBoundingClientRect());
            const gaps = rows.slice(1).map((r, i) => r.y - rows[i].bottom);
            const labels = [...document.querySelectorAll(".macro .spread")].map(
              (n) =>
                n.lastElementChild.getBoundingClientRect().left -
                n.firstElementChild.getBoundingClientRect().right,
            );
            return {
              totals: totals.map(Math.round),
              comparison: num(".energy-copy dd"),
              daily: [
                target[0],
                meals.reduce((sum, m) => sum + m.total[0], 0),
                meals.reduce((sum, m) => sum + (m.eaten ? m.total[0] : 0), 0),
              ].map(Math.round),
              actual: num(".energy-number b,.macro b"),
              expected,
              percent: num(".percentage,.macro em"),
              gaps,
              labels,
              bars,
            };
          }, eaten);
          assert.deepEqual(result.comparison, result.daily);
          assert.deepEqual(result.actual, result.totals);
          assert.deepEqual(result.percent, result.expected);
          assert.ok(
            result.bars.every(
              (v, i) =>
                Math.abs(v - Math.min(result.expected[i + 1], 100)) <= 1,
            ),
          );
          assert.ok(Math.min(...result.gaps, ...result.labels) >= 5);
          return result.totals;
        };
        const before = await read();
        const previous = await p
          .locator(".meal img")
          .first()
          .getAttribute("src");
        await click(".more-meal");
        await click(".switch-meal:visible");
        await p
          .locator(".dialog .library article button:first-child")
          .nth(
            (await p
              .locator(".dialog .library article img")
              .first()
              .getAttribute("src")) === previous
              ? 1
              : 0,
          )
          .click();
        const after = await read();
        assert.notDeepEqual(before, after);
        await click(".total-switch button:last-child");
        await read(true);
        await click(".more-meal");
        await click(".meal-menu .eaten, .row-actions .eaten:visible");
        await read(true);
        await click(".more-meal");
        await click(".meal-menu .eaten, .row-actions .eaten:visible");
        await click(".total-switch button:first-child");
        console.log(width, lang, before, after);
      }
      await p.close();
    }),
  );
} finally {
  await browser.close();
}
