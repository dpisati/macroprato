import { chromium } from "playwright";
import { demo, distribution } from "../src/plan.ts";
import { emptyDay, fillPlan, dateKey } from "../src/calendar.ts";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 1366]) {
    const pt = width !== 390;
    const p = await b.newPage({
      viewport: { width, height: 850 },
      hasTouch: true,
      isMobile: width < 600,
    });
    p.setDefaultTimeout(4800);
    const profile = {
      ...demo,
      ...distribution(Array(7).fill(3), Array(7).fill(2)),
    };
    const day = fillPlan(emptyDay(profile), profile, [], 3);
    const data = {
      profile,
      calendar: { [dateKey(new Date())]: day },
      pt,
      dark: pt,
      favs: [],
      swaps: {},
    };
    await p.addInitScript((data) => {
      if (!localStorage.getItem("plateplan.v1"))
        localStorage.setItem("plateplan.v1", JSON.stringify(data));
    }, data);
    await p.goto("http://127.0.0.1:5184");
    const g = p.locator(".daily-card .meal");
    await g.first().waitFor();
    await p
      .locator("article[data-order]")
      .first()
      .evaluate((el) => el.scrollIntoView({ block: "start" }));
    await p.waitForTimeout(250);
    const read = () =>
      p
        .locator("article[data-order]")
        .evaluateAll((els) => els.map((el) => el.dataset.order).join(""));
    console.log(
      width,
      await read(),
      await p.evaluate(() => document.documentElement.scrollWidth),
    );
    const session = await p.context().newCDPSession(p);
    const a = await g.nth(1).boundingBox(),
      z = await g.first().boundingBox();
    const event = async (type, y) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          y === undefined ? [] : [{ x: a.x + (width === 320 ? 52 : 115), y }],
      });
    const start = await p.evaluate(() => scrollY);
    const list = p.locator(".meal-list");
    const listStart = await list.evaluate(el => el.scrollTop);
    await event("touchStart", a.y + 30);
    for (let i = 1; i <= 6; i++) await event("touchMove", a.y + 30 - i * 19);
    await event("touchEnd");
    await p.waitForTimeout(550);
    console.log(
      "scroll",
      width,
      start,
      await p.evaluate(() => scrollY),
      await read(),
    );
    assert.equal(await read(), "01234");
    await p.evaluate((y) => scrollTo(0, y), start);
    await list.evaluate((el, y) => el.scrollTop = y, listStart);
    await p.waitForTimeout(400);
    await event("touchStart", a.y + 20);
    await p.waitForTimeout(325);
    for (let i = 1; i <= 8; i++)
      await event("touchMove", a.y + 20 + (i * (z.y - a.y)) / 8);
    await event("touchEnd");
    await p.waitForTimeout(170);
    console.log("touch", await read());
    assert.equal(await read(), "10234");
    assert.equal(await p.locator("[role=dialog]").count(), 0);
    await g.first().press("ArrowDown");
    assert.equal(await read(), "01234");
    await p
      .getByRole("button", { name: pt ? "Semana" : "Week", exact: true })
      .first()
      .click();
    await p.locator(".tile:not(.vacant)").first().click();
    assert.equal(await p.locator(".week-move").count(), 0);
    await p
      .getByRole("button", { name: pt ? "Dia" : "Day", exact: true })
      .first()
      .click();
    assert.equal(await read(), "01234");
    await p
      .locator("article[data-order]")
      .first()
      .evaluate((el) => el.scrollIntoView({ block: "start" }));
    await p.waitForTimeout(300);
    const first = await g.first().boundingBox();
    const second = await g.nth(1).boundingBox();
    await p.mouse.move(second.x + 98, second.y + 20);
    await p.mouse.down();
    await p.waitForTimeout(175);
    await p.mouse.move(first.x + 98, first.y + 20, { steps: 9 });
    await p.mouse.up();
    await p.waitForTimeout(120);
    assert.equal(await read(), "10234");
    assert.equal(await p.locator("[role=dialog]").count(), 0);
    console.log("mouse ok");
    await p.mouse.move(second.x + 110, second.y + 25);
    await p.mouse.down();
    await p.waitForTimeout(150);
    await p.mouse.move(first.x + 110, first.y + 20, { steps: 6 });
    await p.keyboard.press("Escape");
    await p.mouse.up();
    assert.equal(await read(), "10234");
    console.log("escape ok");
    await p.locator(".daily-card .meal").nth(1).tap();
    await p.locator("[role=dialog]").first().waitFor();
    await p.keyboard.press("Escape");
    await p.waitForTimeout(320);
    await p.evaluate(() => navigator.serviceWorker.ready);
    for (const [i, action, order] of [
      [0, "bottom", "02341"],
      [4, "top", "10234"],
      [0, "down", "01234"],
      [1, "up", "10234"],
    ]) {
      await p.locator(".daily-card .more-meal").nth(i).click();
      await p.locator(".meal-menu .move-" + action).click();
      await p.waitForTimeout(180);
      assert.equal(await read(), order);
    }
    await p.context().setOffline(true);
    await p.reload();
    await g.first().waitFor();
    assert.equal(await read(), "10234");
    console.log("offline ok");
    await p.close();
  }
} finally {
  await b.close();
}
