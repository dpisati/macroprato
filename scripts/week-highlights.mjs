import { chromium } from "playwright";
import { demo } from "../src/plan.ts";
import assert from "node:assert/strict";
import { dateKey, offsetDate, emptyDay, editMeal } from "../src/calendar.ts";
const now = new Date();
const mon = offsetDate(now, -((now.getDay() + 6) % 7));
const keys = Array.from({ length: 7 }, (_, n) => dateKey(offsetDate(mon, n)));
const day = editMeal(editMeal(emptyDay(demo), 0, 0), 2, 6);
const cal = Object.fromEntries(keys.map((k) => [k, structuredClone(day)]));
cal[keys[2]].meals[0].eaten = true;
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1512, 1366, 1100, 1024, 768, 390, 320]) {
    const p = await b.newPage({
      viewport: { width, height: 820 },
      locale: width === 1512 ? "en-US" : "pt-BR",
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => console.log(e.message));
    await p.addInitScript(
      (d) => {
        if (window !== top) return;
        if (!localStorage.getItem("plateplan.v1"))
          localStorage.setItem("plateplan.v1", JSON.stringify(d));
      },
      {
        dark: width === 390 || width === 1366,
        profile: demo,
        calendar: cal,
        favs: [0, 7, 12],
        pt: width !== 1512,
      },
    );
    await p.goto(process.env.BASE_URL ?? "http://127.0.0.1:5184/");
    const click = (s) => p.click(s);
    await click(".view-switch button:first-child");
    await p.waitForSelector(".week-pie");
    await p.locator(".meal-cell .tile").nth(2).click();
    const summary = p.locator(".week-summary-trigger");
    const box = await summary.boundingBox(),
      modes = await p.locator(".view-switch").boundingBox();
    assert.equal(box.height, modes.height);
    assert.equal(box.y, modes.y);
    assert.ok(modes.x - box.x - box.width <= 10);
    await summary.hover();
    await summary.locator('[role="tooltip"]').waitFor();
    await click(".week-summary-trigger");
    await p.waitForSelector(".dialog .summary");
    assert.match(await p.locator(".dialog h2").innerText(), /Wed|Qua/i);
    await click(".dialog .total-switch button:last-child");
    assert.equal(
      await p
        .locator(".dialog .total-switch button:last-child")
        .getAttribute("aria-pressed"),
      "true",
    );
    await p.keyboard.press("Escape");
    await p.waitForSelector(".matrix");
    if (width <= 760) await click(".legend-trigger");
    const fruit = p.locator(".keyline button.k7");
    const count = () => p.locator(".tile[data-highlight=on]").count();
    assert.equal(
      await p.locator(".keyline button[aria-pressed]:visible").count(),
      8,
    );
    if (width > 760) {
      await fruit.hover();
      assert.equal(await count(), 7);
      assert.equal(await fruit.getAttribute("aria-pressed"), "false");
      await p.mouse.move(0, 0);
      assert.equal(await count(), 0);
    }
    await fruit.click();
    await p.mouse.move(0, 0);
    assert.equal(await count(), 7);
    assert.equal(await p.locator(".tile[data-highlight=off]").count(), 7);
    assert.equal(await fruit.getAttribute("aria-pressed"), "true");
    if (width > 760) {
      await p.locator(".keyline button.k4").hover();
      assert.equal(await count(), 14);
      await p.mouse.move(0, 0);
      assert.equal(await count(), 7);
    }
    await fruit.click();
    assert.equal(await count(), 0);
    console.log(
      width,
      await p
        .locator(".matrix-filter")
        .evaluate((e) => [
          e.offsetHeight,
          e.scrollWidth - e.clientWidth,
          document.body.scrollWidth - innerWidth,
        ]),
    );
    if (width === 1512 || width === 768) {
      const cells = p.locator(".meal-cell");
      const target = cells.nth(1);
      await target.locator(".tile").focus();
      await p.keyboard.press("Tab");
      assert.ok(
        await target
          .locator(".fav-action")
          .evaluate((e) => e === document.activeElement),
      );
      await target.locator(".fav-action").click();
      assert.equal(
        await target.locator(".fav-action").getAttribute("aria-pressed"),
        "false",
      );
      await cells.nth(2).hover();
      assert.ok(await cells.nth(2).locator(".discard").isDisabled());
      assert.ok(await cells.nth(2).locator(".switch-meal").isDisabled());
      await target.hover();
      await target.locator(".switch-meal").click();
      await p.waitForSelector(".swap-controls");
      await p.keyboard.press("Escape");
      await p.waitForSelector(".swap-controls", { state: "hidden" });
      await target.hover();
      await target.locator(".duplicate-meal").click();
      await p.waitForFunction(
        () => document.querySelectorAll(".meal-cell").length === 15,
      );
      await target.hover();
      await target.locator(".discard").click();
      await p.waitForFunction(
        () => document.querySelectorAll(".meal-cell").length === 14,
      );
      console.log(width, "keyboard,favorite,swap,duplicate,delete,eaten OK");
    }
    await p.close();
  }
} finally {
  await b.close();
}
