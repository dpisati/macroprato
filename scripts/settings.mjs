import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [320, 375, 390, 430, 768, 1366].map(async (width) => {
      const p = await browser.newPage({
        viewport: { width, height: 780 },
        isMobile: width <= 768,
        hasTouch: width <= 768,
      });
      p.setDefaultTimeout(5000);
      await p.goto(process.env.APP_URL || "http://127.0.0.1:5184");
      await p.evaluate(async () => {
        await navigator.serviceWorker.ready;
        await document.fonts.ready;
      });
      const click = (s) => p.locator(s).first().click();
      for (const pt of [false, true]) {
        if (pt) {
          await click(".myprofile");
          await p.locator("select[name=language]").selectOption("pt");
          await click(".identity-actions [type=submit]");
        }
        for (const i of [1, 2, 3, 0]) {
          await p.locator("nav button").nth(i).click();
          assert.equal(
            await p
              .locator(".device-status")
              .getByText(
                /Available offline|Disponível offline|Scientific sources|Fontes científicas/i,
              )
              .count(),
            0,
          );
        }
        await p
          .getByRole("button", {
            name: pt ? "Configurações" : "Settings",
            exact: true,
          })
          .click();
        await p
          .locator(".device-status")
          .getByText(/Available offline|Disponível offline/)
          .waitFor();
        assert.ok((await p.locator(".sources a[href^=https]").count()) >= 4);
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await click(".return-link");
        await click(".meal");
        const buttons = p.locator(".quick-actions button");
        assert.equal(await buttons.count(), 3);
        for (const name of pt ? ["Trocar", "Remover"] : ["Swap", "Remove"])
          assert.equal(
            await p
              .locator(".quick-actions")
              .getByRole("button", { name, exact: true })
              .count(),
            1,
          );
        if (process.env.PREVIEW && width === 320)
          await p.screenshot({
            path: process.env.PREVIEW + "/detail" + pt + ".png",
          });
        const boxes = await buttons.evaluateAll((bs) =>
          bs.map((b) => [
            b.offsetWidth,
            b.offsetHeight,
            b.offsetTop,
            b.innerText,
          ]),
        );
        if (width <= 760)
          for (const box of boxes)
            assert.deepEqual(box, [44, 44, boxes[0][2], ""]);
        const details = await p.evaluate(() => {
          const colors = (s) =>
            Array.from(
              document.querySelectorAll(s),
              (e) => getComputedStyle(e).color,
            );
          return [
            colors(".facts span"),
            colors(".meal-target span"),
            colors(".ingredient-table tbody tr:first-child [data-nutrient]"),
            document.querySelector(".dialog").scrollWidth -
              document.querySelector(".dialog").clientWidth,
            document.querySelector(".meal-target").offsetHeight,
          ];
        });
        console.log(width, pt, boxes[0], details.slice(3));
        assert.equal(new Set(details[0]).size, 4);
        assert.deepEqual(details[0], details[1]);
        assert.deepEqual(details[0], details[2]);
        assert.equal(details[3], 0);
        assert.ok(details[4] < 25);
        await click(".quick-actions .icon");
        assert.equal(await buttons.last().getAttribute("aria-pressed"), "true");
        await click(".quick-actions .icon");
        await p.keyboard.press("Escape");
        await p.locator(".dialog").waitFor({ state: "hidden" });
      }
      await p.close();
    }),
  );
} finally {
  await browser.close();
}
