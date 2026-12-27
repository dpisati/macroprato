import { chromium } from "playwright";
import assert from "node:assert/strict";
import { demo } from "../src/plan.ts";
import { dateKey, editMeal, emptyDay } from "../src/calendar.ts";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 1000, 1440]) {
    const mobile = width < 1000;
    const p = await browser.newPage({
      viewport: { width, height: 800 },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(8500);
    const profile = { ...demo, count: 6 };
    const key = dateKey(new Date());
    const plan = editMeal(
      editMeal(editMeal(emptyDay(profile), 0, 1), 1, 0),
      2,
      6,
    );
    plan.meals[0].eaten = true;
    plan.meals[1].time = "10:00";
    plan.meals[2].time = "12:00";
    await p.addInitScript(
      (data) => {
        if (window === top && !localStorage.getItem("plateplan.v1"))
          localStorage.setItem("plateplan.v1", JSON.stringify(data));
      },
      {
        profile,
        calendar: { [key]: plan },
        pt: width === 320 || width === 1000,
        dark: width === 390,
        swaps: {},
        favs: [],
      },
    );
    await p.goto(process.env.BASE_URL || "http://127.0.0.1:5184/", {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    const rows = p.locator(".daily-card article");
    const press = (locator) => (mobile ? locator.tap() : locator.click());
    const open = async (i) => {
      const row = rows.nth(i);
      if (mobile) {
        await press(row.locator(".more-meal"));
        await press(p.locator(".meal-menu .reorder-meal"));
      } else {
        await row.hover();
        await row.locator(".row-actions .reorder-meal").press("Enter");
      }
      await p.waitForSelector(".reorder-choices");
      assert.ok(await p.locator('[data-destination="0"]').isDisabled());
      assert.ok(
        await p
          .locator(".dialog")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
    };
    const data = () =>
      p.evaluate(
        (k) =>
          JSON.parse(localStorage.getItem("plateplan.v1")).calendar[k].meals,
        key,
      );
    await open(1);
    if (width === 320 && process.env.REORDER_SHOT)
      await p.locator(".dialog").screenshot({ path: process.env.REORDER_SHOT });
    await p.keyboard.press("Escape");
    assert.deepEqual(await data(), plan.meals);
    await open(1);
    await press(p.locator('[data-destination="2"]'));
    await p.waitForSelector(".dialog", { state: "hidden" });
    await p.reload({ waitUntil: "domcontentloaded" });
    await rows.first().waitFor();
    const result = await data();
    assert.equal(result[2].id, 0);
    assert.deepEqual(result[2].ingredients, plan.meals[1].ingredients);
    assert.equal(result[1].id, 6);
    assert.equal(result[1].time, "10:00");
    await open(2);
    await press(p.locator('[data-destination="3"]'));
    await p.waitForSelector(".dialog", { state: "hidden" });
    const moved = await data();
    assert.equal(moved[2].id, -1);
    assert.equal(moved[3].id, 0);
    assert.deepEqual(moved[0], plan.meals[0]);
    assert.ok(
      await rows.evaluateAll((els) =>
        els.every((el) => el.scrollWidth <= el.clientWidth + 2),
      ),
    );
    console.log(width, "swap, move, cancel, eaten protection, reload OK");
    await p.close();
  }
} finally {
  await browser.close();
}
