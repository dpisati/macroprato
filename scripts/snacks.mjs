import { chromium } from "playwright";
import assert from "node:assert/strict";
import { demo } from "../src/plan.ts";
import { dateKey, emptyDay, editMeal } from "../src/calendar.ts";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const pt of [false, true]) {
    const p = await b.newPage({
      viewport: { width: pt ? 320 : 1366, height: 800 },
    });
    p.setDefaultTimeout(4000);
    const key = dateKey(new Date());
    const day = editMeal(
      editMeal(emptyDay({ ...demo, count: 3 }), 0, 47),
      2,
      48,
    );
    await p.addInitScript(
      (data) => {
        if (!localStorage["plateplan.v1"])
          localStorage["plateplan.v1"] = JSON.stringify(data);
      },
      { pt, calendar: { [key]: day } },
    );
    await p.goto("http://127.0.0.1:5184");
    const click = (s) => p.locator(s).first().click();
    await click(".adjustments button");
    const minus = p.locator(".count-stepper:has(#nutrition-snacks) button:first-child");
    for (let i = 0; i < 3 && await minus.isEnabled(); i++) await minus.click();
    assert.equal(await p.locator("#nutrition-snacks").inputValue(), "0");
    await click(".profile-actions button[type=submit]");
    await click(".adjustments button");
    await p.locator(".balance table").waitFor();
    assert.equal(await p.locator(".balance input").count(), 0);
    await click(".balance [data-ui=toggle]:last-child");
    await click(".balance .cancel");
    await click(".adjustments button:last-child");
    await p.locator(".snack-option").nth(1).click();
    assert.ok(
      await p
        .locator(".dialog")
        .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    );
    await click(".snacks [data-ui=dialog-actions] button:last-child");
    await p.reload();
    await p.locator(".dish-title").first().waitFor();
    assert.equal(await p.locator(".dish-title").count(), 3);
    console.log(pt, "profile, proportions, snack and reload OK");
    await p.close();
  }
} finally {
  await b.close();
}
