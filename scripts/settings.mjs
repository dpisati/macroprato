import { chooseOption } from "./choose.mjs";
import { demo } from "../src/plan.ts";
import { dateKey, emptyDay, editMeal } from "../src/calendar.ts";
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
      await p.getByRole("button", { name: "Skip", exact: true }).click();
      await p.evaluate(
        (day) => {
          const data = JSON.parse(localStorage.getItem("plateplan.v1") || "{}");
          localStorage.setItem(
            "plateplan.v1",
            JSON.stringify({ ...data, ...day }),
          );
        },
        {
          profile: demo,
          calendar: { [dateKey(new Date())]: editMeal(emptyDay(demo), 2, 6) },
        },
      );
      await p.reload();
      await p.evaluate(async () => {
        await navigator.serviceWorker.ready;
        await document.fonts.ready;
      });
      const click = (s) => p.locator(s).first().click();
      for (const pt of [false, true]) {
        if (pt) {
          await click(".settings-link");
          await p.getByRole("button", {name:"Português",exact:true}).click();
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
        const tabs = p.getByRole("tab");
        assert.equal(await tabs.count(), 4);
        const tabWidths = await tabs.evaluateAll((bs) =>
          bs.map((b) => [b.clientWidth, b.scrollWidth]),
        );
        assert.ok(tabWidths.every(([a, b]) => a >= b));
        await tabs.first().press("ArrowRight");
        await p.locator(".likes").waitFor();
        await p.locator(".likes .chips button").first().click();
        await tabs.nth(1).press("ArrowRight");
        await chooseOption(p.locator("[name=risk]"), "1");
        await tabs.nth(2).press("Home");
        await p.locator(".units button:last-child").click();
        await tabs.first().press("End");
        await tabs.last().press("ArrowLeft");
        assert.equal(await p.locator("[name=risk]").getAttribute("value"), "1");
        await tabs.nth(2).press("ArrowLeft");
        assert.equal(
          await p
            .locator(".likes .chips button")
            .first()
            .getAttribute("aria-pressed"),
          "true",
        );
        if (process.env.PREVIEW && pt)
          await p.screenshot({
            path: process.env.PREVIEW + "/tabs" + width + ".png",
          });
        await tabs.nth(1).press("End");
        await p
          .locator(".device-status")
          .getByText(/Available offline|Disponível offline/)
          .waitFor();
        const update = p.locator(".version-check button");
        const box = await update.boundingBox();
        await update.click();
        await p
          .locator(".version-check button")
          .filter({ hasText: pt ? "Versão atual" : "Up to date" })
          .waitFor();
        assert.deepEqual(await update.boundingBox(), box);
        assert.equal(await p.locator(".version-check > *").count(), 1);
        for (const trigger of await p
          .locator(".sources [data-slot=accordion-trigger]")
          .all())
          await trigger.click();
        await p.locator(".sources a[href*=pubmed]").first().waitFor();
        assert.ok((await p.locator(".sources a[href^=https]").count()) >= 4);
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await p.locator("[role=dialog] .sources").waitFor();
        assert.ok(
          await p.evaluate(
            () =>
              document.querySelector(".settings-link").getBoundingClientRect()
                .left >=
              document.querySelector(".myprofile").getBoundingClientRect()
                .right,
          ),
        );
        await p.keyboard.press("Escape");
        await p.locator(".dialog").waitFor({ state: "hidden" });
        assert.ok(
          await p
            .locator(".mini")
            .evaluateAll((rows) =>
              rows.every(
                (row) =>
                  row.scrollWidth <= row.clientWidth + 1 &&
                  row.firstElementChild.offsetHeight ===
                    row.lastElementChild.offsetHeight,
              ),
            ),
        );
        await click(".meal strong");
        const buttons = p.locator(".quick-actions button");
        assert.equal(await buttons.count(), 3);
        assert.equal(
          await buttons.first().evaluate((b) => b.classList.contains("icon")),
          true,
        );
        const centers = await buttons.evaluateAll((bs) =>
          bs.map((b) => {
            const r = b.getBoundingClientRect();
            return [r.x, r.y + r.height / 2];
          }),
        );
        assert.ok(
          centers[0][0] < centers[1][0] &&
            centers[1][0] < centers[2][0] &&
            centers.every((r) => Math.abs(r[1] - centers[0][1]) < 1),
        );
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
            colors(".total-row td"),
            colors(".target-row td"),
            colors(".ingredient-table tbody tr:first-child [data-nutrient]"),
            document.querySelector(".dialog").scrollWidth -
              document.querySelector(".dialog").clientWidth,
            document.querySelector(".target-row th").scrollWidth -
              document.querySelector(".target-row th").clientWidth,
          ];
        });
        console.log(width, pt, boxes[0], details.slice(3));
        assert.equal(new Set(details[0]).size, 4);
        assert.deepEqual(details[0], details[1]);
        assert.deepEqual(details[0], details[2]);
        assert.equal(details[3], 0);
        assert.ok(details[4] < 25);
        await click(".quick-actions .icon");
        assert.equal(
          await buttons.first().getAttribute("aria-pressed"),
          "true",
        );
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
