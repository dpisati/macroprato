import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [320, 375, 390, 430, 768, 1366].map(async (width) => {
      const p = await b.newPage({
        viewport: { width, height: 820 },
        isMobile: width < 760,
        hasTouch: width < 760,
      });
      p.setDefaultTimeout(6000);
      await p.goto(process.env.APP_URL || "http://127.0.0.1:5184");
      await p.getByRole("button", { name: "Skip", exact: true }).click();
      await p.evaluate(async () => {
        await navigator.serviceWorker.ready;
        await document.fonts.ready;
      });
      const click = async (s) => p.locator(s).first().click();
      for (const lang of ["en", "pt"]) {
        if (lang === "pt") {
          await click(".settings-link");
          await p.getByRole("button", {name:"Português",exact:true}).click();
          await click(".identity-actions [type=submit]");
        }
        const read = async () => {
          await p.locator(".ingredient-table").waitFor();
          assert.ok((await p.locator(".directions li").count()) >= 2);
          const result = await p.evaluate(() => {
            const nums = Array.from(
              document.querySelectorAll(".ingredient-table tr"),
              (row) =>
                Array.from(row.querySelectorAll("[data-nutrient]"), (e) => [
                  e.getBoundingClientRect().right -
                    parseFloat(getComputedStyle(e).paddingRight),
                  e.scrollWidth - e.clientWidth,
                  getComputedStyle(e).textAlign,
                ]),
            );
            const labels = Array.from(
              document.querySelectorAll(".ingredient-table tr > :first-child"),
              (c) => c.scrollWidth - c.clientWidth,
            );
            return [
              nums,
              Math.max(...labels),
              document.querySelector(".dialog").offsetWidth,
            ];
          });
          for (const row of result[0])
            row.forEach(([x, over, align], i) => {
              assert.equal(x, result[0][0][i][0]);
              assert.ok(over <= 1, JSON.stringify({ over, i, width, lang }));
              assert.equal(align, "right");
            });
          assert.equal(result[1], 0);
          await p.keyboard.press("Escape");
          await p.locator(".dialog").waitFor({ state: "hidden" });
          return result[2];
        };
        await click("nav button");
        if (await p.locator(".daily-card .add").count()) {
          await click(".fill");
          await p.click('[data-fill="variety"]');
        }
        await click(".meal");
        const w = await read();
        await click("nav button:nth-child(2)");
        const items = p.locator(".library article button:first-child");
        assert.equal(await items.count(), 142);
        for (const i of width === 320 || width === 1366
          ? Array.from({ length: 142 }, (_, i) => i)
          : [0, 7, 12, 17]) {
          await items.nth(i).click();
          await read();
        }
        console.log(width, lang, w, "aligned");
      }
      await p.close();
    }),
  );
} finally {
  await b.close();
}
