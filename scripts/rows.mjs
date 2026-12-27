import { chromium } from "playwright";
import { demo } from "../src/plan.ts";
import { editMeal, emptyDay, dateKey } from "../src/calendar.ts";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [320, 390, 768, 1024, 1366].map(async (width) => {
      const p = await b.newPage({
        viewport: { width, height: 850 },
        isMobile: width < 760,
        hasTouch: width < 760,
      });
      const profile = { ...demo, count: 3 },
        key = dateKey(new Date());
      const empty = emptyDay(profile);
      const full = [47, 48, 49].reduce(
        (day, id, i) => editMeal(day, i * 2, id),
        empty,
      );
      await p.addInitScript(
        (data) => (localStorage["plateplan.v1"] ??= JSON.stringify(data)),
        {
          pt: width === 320 || width === 768,
          profile,
          calendar: { [key]: empty },
        },
      );
      await p.goto(process.env.APP_URL || "http://127.0.0.1:5184/");
      const measure = async () => {
        await p.waitForSelector(".daily-card article");
        await p.evaluate(() => document.fonts.ready);
        return p.evaluate(() =>
          [...document.querySelectorAll(".daily-card article, .summary")].map(
            (el) => {
              let r = el.getBoundingClientRect();
              return [
                r.top + scrollY,
                r.height,
                el.querySelector("button")?.getBoundingClientRect().height,
                el.querySelector(".total-switch")?.getBoundingClientRect().top -
                  r.top || 0,
              ];
            },
          ),
        );
      };
      const columns = () =>
        p.evaluate(() => {
          const rect = (s) => document.querySelector(s).getBoundingClientRect();
          const tile = rect(".slot-placeholder, .meal img");
          return [
            tile.left,
            tile.width,
            tile.height,
            rect(".slot-name,.dish-title").left,
            rect(".add small,.meal strong").right,
          ];
        });
      const before = await measure();
      const emptyCols = await columns();
      if (width < 760) {
        assert.ok(
          await p
            .locator(".daily-card")
            .evaluate(
              (el) =>
                getComputedStyle(el).padding === "0px" &&
                getComputedStyle(el).borderTopWidth === "0px",
            ),
        );
        const today = await p.locator(".toolbar .today").boundingBox();
        assert.ok(Math.abs(today.x + today.width / 2 - width / 2) < 1);
      }
      const verifyControls = async () => {
        const layout = await p.evaluate(() => {
          const rect = (s) => document.querySelector(s).getBoundingClientRect();
          const views = [...document.querySelectorAll(".view-switch button")];
          return {
            order: views.map((b) => b.innerText),
            left: views.map((b) => b.getBoundingClientRect().left),
            heights: [...document.querySelectorAll(".total-switch button")].map(
              (b) => b.getBoundingClientRect().height,
            ),
            gap: rect(".energy .ring").top - rect(".total-switch").bottom,
          };
        });
        console.log(width, JSON.stringify(layout));
        assert.deepEqual(
          layout.order,
          width === 320 || width === 768 ? ["Semana", "Dia"] : ["Week", "Day"],
        );
        assert.ok(layout.left[0] < layout.left[1]);
        assert.deepEqual(layout.heights, [44, 44]);
        assert.ok(layout.gap >= 25.9);
      };
      await verifyControls();
      await p.evaluate(
        ({ key, full }) => {
          let data = JSON.parse(localStorage["plateplan.v1"]);
          data.calendar[key] = full;
          localStorage["plateplan.v1"] = JSON.stringify(data);
        },
        { key, full },
      );
      await p.reload();
      await p.waitForSelector(".dish-title");
      const after = await measure();
      const fullCols = await columns();
      if (width <= 760) {
        await p.locator(".daily-card .more-meal").first().focus();
        const spacing = await p
          .locator(".daily-card article")
          .evaluateAll((rows) =>
            rows.map((row) => {
              const kcal = row
                .querySelector(".meal strong")
                .getBoundingClientRect();
              const menu = row
                .querySelector(".more-meal")
                .getBoundingClientRect();
              return [
                menu.left - kcal.right,
                row.getBoundingClientRect().right - menu.right,
                Math.abs(
                  menu.top + menu.height / 2 - kcal.top - kcal.height / 2,
                ),
              ];
            }),
          );
        console.log(width, "menu spacing", spacing);
        assert.ok(
          spacing.every(
            ([gap, inset, offset]) => gap >= 9.9 && inset >= 6 && offset < 1,
          ),
        );
      }
      assert.ok(
        emptyCols.every((v, i) => Math.abs(v - fullCols[i]) <= 1),
        JSON.stringify({ width, emptyCols, fullCols }),
      );
      assert.equal(await p.locator(".adjustments button > svg").count(), 3);
      assert.ok(
        await p
          .locator(".adjustments button")
          .evaluateAll((bs) =>
            bs.every(
              (b) =>
                b.scrollWidth <= b.clientWidth + 1 &&
                b.scrollHeight <= b.clientHeight + 1,
            ),
          ),
      );
      const gaps = await p.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect();
        const actions = box(".adjustments"),
          burn = box(".burn"),
          goal = box(".summary-goal");
        return [
          actions.top - box(".macro.color2 .track").bottom,
          burn.top - actions.bottom,
          goal.top - burn.bottom,
        ];
      });
      if (width >= 768) await p.locator(".burn").hover();
      for (const item of [".burn", ".summary-goal"])
        assert.ok(
          await p.locator(item).evaluate((el) => {
            const css = getComputedStyle(el);
            return (
              css.borderTopWidth === "0px" &&
              css.backgroundColor === "rgba(0, 0, 0, 0)"
            );
          }),
        );
      console.log(width, gaps);
      assert.ok(gaps.every((v) => Math.abs(v - 16) < 1));
      if (process.env.PREVIEW)
        await p.locator(".summary").screenshot({
          path: process.env.PREVIEW + "/summary" + width + ".png",
        });
      console.log(width, JSON.stringify(before), JSON.stringify(after));
      assert.deepEqual(
        after.map((r) => r[0]),
        before.map((r) => r[0]),
      );
      assert.deepEqual(
        after.slice(1).map((r) => r[1]),
        before.slice(1).map((r) => r[1]),
      );
      const inset = width > 1024 ? 20 : 16;
      assert.equal(after[0][3], inset);
      assert.ok(
        await p.locator(".summary").evaluate((e, px) => {
          const css = getComputedStyle(e);
          return [
            "paddingTop",
            "paddingRight",
            "paddingBottom",
            "paddingLeft",
          ].every((k) => parseFloat(css[k]) === px);
        }, inset),
      );
      assert.equal(await p.locator(".summary .summary-goal").count(), 1);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "/slots" + width + ".png",
        });
      const positions = () =>
        p.evaluate(() =>
          [
            ".summary",
            ".summary .ring",
            ".energy-copy",
            ".macro",
            ".adjustments",
            ".burn",
            ".summary-goal",
          ].map((sel) => {
            const r = document.querySelector(sel).getBoundingClientRect();
            return [r.left, r.top + scrollY, r.height].map(Math.round);
          }),
        );
      const planned = await positions();
      await p.locator(".total-switch button").last().click();
      assert.deepEqual(await positions(), planned);
      assert.ok(await p.locator(".summary .summary-goal").isVisible());
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "/green" + width + ".png",
          fullPage: true,
        });
      await verifyControls();
      await p.locator(".summary-goal").click();
      await p.waitForSelector(".nutrition-fields");
      await p.close();
    }),
  );
} finally {
  await b.close();
}
