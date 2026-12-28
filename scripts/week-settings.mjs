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
    n === 1
      ? emptyDay(profile)
      : editMeal(
          editMeal(editMeal(emptyDay(profile), 0, n ? 1 : 0), 2, n ? 149 : 151),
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
    const geometry = await p
      .locator(
        ".toolbar .today,.toolbar .date-select,.week-summary-trigger,.view-switch,.view-switch button",
      )
      .evaluateAll((nodes) =>
        nodes.map((e) => {
          const r = e.getBoundingClientRect();
          return [r.width, r.height, r.y, e.scrollWidth - e.clientWidth];
        }),
      );

    if (!compact) {
      const rows = () =>
        p
          .locator(".matrix tbody tr")
          .evaluateAll((nodes) =>
            nodes.map((e) => [
              e.offsetHeight,
              e.getBoundingClientRect().y + scrollY,
            ]),
          );
      const before = await rows();
      const tiles = await p.locator(".meal-cell .tile").evaluateAll((nodes) =>
        nodes.map((tile) => {
          const cell = tile.getBoundingClientRect();
          const icon = tile.querySelector(".mark").getBoundingClientRect();
          const title = tile
            .querySelector("span:not(.mark)")
            .getBoundingClientRect();
          return [
            icon.x - cell.x,
            icon.y - cell.y,
            Math.abs(title.x + title.width / 2 - cell.x - cell.width / 2),
            Math.abs(title.y + title.height / 2 - cell.y - cell.height / 2),
          ];
        }),
      );
      for (const [left, top, dx, dy] of tiles) {
        assert.equal(left, tiles[0][0]);
        assert.equal(top, tiles[0][1]);
        assert.ok(dx < 1 && dy < 1);
      }
      for (const n of [2, 1, 3, 9, 8, 15]) {
        await p.locator(".matrix tbody .tile").nth(n).hover();
        assert.deepEqual(await rows(), before);
      }
      for (const [i, [w, h, y, overflow]] of geometry.entries()) {
        assert.equal(h, 40);
        assert.equal(y, geometry[0][2]);
        if (i === 2) assert.equal(w, geometry[1][0]);
        if (i === 1) assert(w <= 136);
        if (i === 3 && width >= 1024) assert.equal(w, geometry[0][0]);
        assert(overflow <= 1);
      }
    }
    if (!compact) {
      await p.locator(".week-pie").nth(1).focus();
      await p.keyboard.press("Enter");
      await p.waitForSelector(".days button:nth-child(2)[aria-pressed=true]");
      await p.click(".view-switch button:first-child");
    }
    const pie = p.locator(".week-pie").nth(4);
    if (compact) await pie.locator(".week-disc").tap();
    else await pie.hover();
    await p.waitForSelector(".week-breakdown");
    await pie.locator(".week-calories").click();
    await p.waitForSelector(".days button:nth-child(5)[aria-pressed=true]");
    if (!compact) {
      const top = async (selector) =>
        (await p.locator(selector).first().boundingBox()).y;
      assert.equal(await top(".days button"), await top(".total-switch"));
      assert.ok(
        (await p.locator(".daily-card article").first().boundingBox()).height >=
          120,
      );
    }
    await p.click(".settings-link");
    let bounds;
    for (const i of [0, 2, 3, 1]) {
      await p.click("#tab-" + i);
      const rect = await p.locator(".profile-dialog").boundingBox();
      if (bounds) assert.deepEqual(rect, bounds);
      bounds = rect;
      const size = await p
        .locator("#panel-" + i)
        .evaluate((e) => [
          e.clientHeight,
          e.scrollHeight - e.clientHeight,
          e.scrollWidth - e.clientWidth,
        ]);
      assert.equal(size[2], 0);
      if (i === 0) {
        if (height >= 900) assert.equal(size[1], 0);
        if (height < 700) assert.ok(size[1] > 0);
        const extra = await p
          .locator("#panel-0")
          .evaluate(
            (panel) =>
              panel.getBoundingClientRect().bottom -
              panel.querySelector(".alert-setting").getBoundingClientRect()
                .bottom,
          );
        assert.ok(
          extra <= 1,
          "General should not stretch to fill the viewport",
        );
      } else {
        assert.equal(await p.locator("#panel-0").isVisible(), false);
      }
    }
    for (const i of [0, 1]) {
      const section = p.locator(".food-sections .likes").nth(i),
        toggle = section.locator("[data-slot=accordion-trigger]");
      await toggle.click();
      await section.locator(".multi-select").waitFor({ state: "hidden" });
      await toggle.click();
      await section.locator(".multi-select").click();
      await p.waitForSelector(".multi-options");
      await p.keyboard.press("Escape");
      await p.waitForSelector(".multi-options", { state: "hidden" });
      await section.locator(".multi-select").click();
      const items = p.getByRole("menuitemcheckbox");
      for (const n of [0, 1]) {
        await items.nth(n).click();
        assert.equal(await items.nth(n).getAttribute("aria-checked"), "true");
      }
      await p
        .getByRole("menuitem", { exact: true, name: pt ? "Concluir" : "Done" })
        .click();
    }
    await p.reload({ timeout: 30000 });
    const prefs = await p.evaluate(
      () => JSON.parse(localStorage.getItem("plateplan.v1")).preferences,
    );
    assert.equal(prefs.preferredFoods.length, 2);
    assert.equal(prefs.avoid.length, 2);
    await p.click(".myprofile");
    await p.click(".nutrition-link");
    const protein = p.locator("#nutrition-protein");
    await protein.focus();
    await p.waitForTimeout(250);
    const profileBounds = () =>
      protein.evaluate((el) => {
        const modal = el.closest('[role="dialog"]');
        const body = el.closest(".nutrition-fields");
        return [
          modal.offsetHeight,
          modal.getBoundingClientRect().top,
          body.scrollHeight,
          body.scrollTop,
        ];
      });
    const initial = await profileBounds();
    await protein.press("Enter");
    await p.waitForSelector(".multi-options [role=menuitemradio]:focus");
    await p.keyboard.press("ArrowDown");
    assert.deepEqual(await profileBounds(), initial);
    await p.keyboard.press("Escape");
    await p.waitForSelector(".multi-options", { state: "hidden" });
    await p.waitForSelector("#nutrition-protein:focus");
    console.log(width, pt ? "PT" : "EN", "ok");
    await p.close();
  }
} finally {
  await b.close();
}
