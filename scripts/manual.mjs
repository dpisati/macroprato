import assert from "node:assert/strict";
import { chromium } from "playwright";
import { demo } from "../src/plan.ts";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 1366]) {
    for (const pt of [false, true]) {
      const p = await b.newPage({
        viewport: { width, height: 800 },
        isMobile: width < 600,
        hasTouch: width < 600,
      });
      p.setDefaultTimeout(6000);
      const click = (s) => p.locator(s).first().click(),
        photo = async (name) => {
          if (process.env.PREVIEW)
            await p.screenshot({
              path: process.env.PREVIEW + "/" + name + width + pt + ".png",
            });
        };
      await p.goto(process.env.APP_URL || "http://127.0.0.1:5184");
      await p.getByRole("button", { name: "Skip", exact: true }).click();
      await p.evaluate(
        async ({ pt, demo }) => {
          await navigator.serviceWorker.ready;
          localStorage.setItem(
            "plateplan.v1",
            JSON.stringify({
              profile: { ...demo, risk: pt ? -1 : 0, weight: 115 },
              calendar: {},
              pt,
            }),
          );
        },
        { pt, demo },
      );
      await p.reload();
      await click(".schedule-add");
      await click('.add-recipe [data-ui="date-field"]');
      const option = p
        .locator(".date-dialog [data-date]:not([disabled])")
        .nth(1);
      const target = await option.getAttribute("data-date");
      await option.click();
      await p.locator(".add-recipe fieldset input").nth(1).check();
      await click(".add-recipe .identity-actions button:last-child");
      await p.locator(".dish-title").waitFor();
      assert.equal(await p.locator(".fill,.limited,.health-step").count(), 0);
      assert.match(await p.locator(".burn").innerText(), /kcal/);
      assert.equal(
        await p.locator(".energy-number").innerText(),
        await p.locator(".meal strong").innerText(),
      );
      await click(".adjustments button");
      await p.locator(".target-review").waitFor();
      assert.equal(await p.locator("[name=weight]").inputValue(), "115");
      if (pt) assert.equal(await p.locator("[name=risk]").count(), 1);
      await p.keyboard.press("Escape");
      await click(".view-switch button:last-child");
      assert.equal(await p.locator(".matrix tfoot td").count(), 7);
      assert.equal(await p.locator(".tile:not(.vacant)").count(), 1);
      assert.equal(await p.locator(".fill").count(), 0);
      await click(".view-switch button:first-child");
      await click(".total-switch button:last-child");
      assert.equal(await p.locator(".energy-number").innerText(), "0 kcal");
      assert.equal(await p.locator(".macro .track").count(), 3);
      await p.reload();
      await click("nav button:first-child");
      await p.locator(".dish-title").waitFor();
      assert.equal(await p.locator(".meal strong").count(), 1);
      assert.equal(
        await p.evaluate(
          (target) =>
            JSON.parse(localStorage["plateplan.v1"]).calendar[target].meals[1]
              .id,
          target,
        ),
        0,
      );
      console.log(width, pt, "Manual OK");
      await p.close();
    }
  }
} finally {
  await b.close();
}
