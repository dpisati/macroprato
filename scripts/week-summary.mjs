import { chromium } from "playwright";
import assert from "node:assert/strict";
import { demo } from "../src/plan.ts";
import { dateKey, offsetDate, emptyDay, editMeal } from "../src/calendar.ts";
const now = new Date(),
  mon = offsetDate(now, -((now.getDay() + 6) % 7));
const profile = { ...demo, count: 3 };
const calendar = Object.fromEntries(
  Array.from({ length: 7 }, (_, n) => [
    dateKey(offsetDate(mon, n)),
    n === 6
      ? editMeal(emptyDay(profile), 2, 149)
      : n === 1
        ? emptyDay(profile)
        : editMeal(
            editMeal(
              editMeal(emptyDay(profile), 0, n ? 1 : 0),
              2,
              n ? 149 : 151,
            ),
            4,
            n ? 148 : 153,
          ),
  ]),
);
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height, pt] of [
    [1440, 1000, true],
    [1366, 768, false],
    [1025, 900, true],
    [768, 1024, false],
    [1920, 1080, true],
    [1920, 1200, false],
    [390, 844, true],
    [320, 670, false],
  ]) {
    const compact = width <= 760;
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: compact,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(5000);
    await p.route("https://www.youtube-nocookie.com/**", (r) => r.abort());
    await p.addInitScript(
      (d) => {
        if (top === window && !localStorage.getItem("plateplan.v1"))
          localStorage.setItem("plateplan.v1", JSON.stringify(d));
      },
      { profile, calendar, pt, dark: pt, favs: [], swaps: {} },
    );
    await p.goto(process.env.BASE_URL || "http://127.0.0.1:5184", {
      timeout: 30000,
    });
    await p.click(".view-switch button:first-child");
    await p.waitForSelector(".meal-cell");
    await p.evaluate(() => document.fonts.ready);
    const circle = async () => {
      const dims = await p.locator(".summary .ring").evaluate((el) =>
        [el, el.firstElementChild].map((e) => {
          const r = e.getBoundingClientRect();
          return [r.width, r.height];
        }),
      );
      for (const [w, h] of dims)
        assert(w > 0 && Math.abs(w - h) < 0.05, JSON.stringify(dims));
      return dims[0];
    };
    const esc = async () => {
      await p.keyboard.press("Escape");
      await p.waitForSelector(".dialog", { state: "hidden" });
    };
    const click = async (s) => p.locator(s).first().click();
    const checkDate = async (current) => {
      await p.mouse.move(0, 0);
      await p.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((a) => a instanceof CSSTransition)
            .map((a) => a.finished.catch(() => {})),
        ),
      );
      const fill = (selector) =>
        p
          .locator(selector)
          .evaluate((el) => getComputedStyle(el).backgroundColor);
      assert.equal(await fill(".week-summary-trigger"), "rgba(0, 0, 0, 0)");
      assert.equal(
        (await fill(".toolbar .today")) !== "rgba(0, 0, 0, 0)",
        current,
      );
    };
    await click(".toolbar .today");
    await checkDate(true);
    if (compact) {
      await click(".view-switch button:last-child");
      await click(".plan .days button:not([aria-current])");
      await click(".view-switch button:first-child");
    } else {
      await p.locator(".toolbar .week-step").last().click();
    }
    await checkDate(false);
    await click(".toolbar .today");
    await checkDate(true);
    await click(".week-summary-trigger");
    const size = await circle();
    await esc();
    await click(".week-actions button:last-child");
    await p.waitForSelector(".week-action-days");
    assert.equal(await p.locator(".week-action-days button").count(), 7);
    await click(".week-action-days button:last-child");
    await p.waitForSelector(".snacks");
    assert.equal(
      await p.locator(".adjust-date").getAttribute("datetime"),
      Object.keys(calendar)[6],
    );
    await esc();
    for (const i of [0, 1]) {
      await p.locator(".week-actions button").nth(i).click();
      await click('.week-action-days button:not([data-ui="choice"]):enabled');
      await p.waitForSelector(".balance");
      await esc();
    }
    await click(".week-actions button:first-child");
    await click('.week-action-days [data-ui="choice"]');
    await click('[data-fill="variety"]');
    await p.waitForSelector(".dialog", { state: "hidden" });
    const saved = await p.evaluate(
      () => JSON.parse(localStorage.getItem("plateplan.v1")).calendar,
    );
    for (const k in calendar)
      for (const m of calendar[k].meals)
        if (m.id >= 0)
          assert.equal(saved[k].meals.find((v) => v.i === m.i).id, m.id);
    assert(saved[Object.keys(calendar)[6]].meals.every((m) => m.id >= 0));
    if (dateKey(now) <= Object.keys(calendar)[1])
      assert(saved[Object.keys(calendar)[1]].meals.some((m) => m.id >= 0));
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click(".view-switch button:last-child");
    await p.waitForSelector(".summary .ring");
    const day = await circle();
    await click(".myprofile");
    await p.waitForSelector(".bio");
    const details = await p.evaluate(() =>
      [
        ".bio small",
        ".bmi-link",
        ".nutrition-link svg",
        ".transfer h3 svg",
        ".identity-actions [role=status]",
      ].map((s) => {
        const e = document.querySelector(s),
          r = e.getBoundingClientRect();
        return [
          r.x,
          r.y,
          getComputedStyle(e).fontSize,
          getComputedStyle(e).color,
        ];
      }),
    );
    console.log(width, size, day, details);
    assert(Math.abs(details[2][0] - details[3][0]) < 1);
    if (!compact) assert(details[1][0] > details[0][0]);
    await p.close();
  }
} finally {
  await b.close();
}
