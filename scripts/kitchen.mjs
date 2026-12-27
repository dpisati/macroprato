import assert from "node:assert/strict";
import { chromium } from "playwright";
import { emptyDay, editMeal } from "../src/calendar.ts";
import { demo } from "../src/plan.ts";
const first = "2027-01-04",
  second = "2027-01-05";
const calendar = {
  [first]: editMeal(editMeal(emptyDay(demo), 2, 6), 4, 11),
  [second]: editMeal(emptyDay(demo), 2, 8),
};
const chicken = "Frango cozido";
const total = Object.values(calendar)
  .flatMap((d) => d.meals)
  .reduce((n, m) => n + (m.ingredients[chicken] || 0), 0);
const browser = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [320, 375, 390, 430, 1366].map(async (width) => {
      for (const pt of [false, true]) {
        const p = await browser.newPage({
          viewport: { width, height: 790 },
          hasTouch: width < 760,
          isMobile: width < 760,
        });
        p.setDefaultTimeout(5000);
        await p.addInitScript(
          (data) => {
            if (!localStorage.getItem("plateplan.v1"))
              localStorage.setItem("plateplan.v1", JSON.stringify(data));
          },
          {
            pt,
            calendar,
            prepSelection: {
              first,
              custom: true,
              days: [0, 1],
              eaten: false,
              freeze: false,
            },
          },
        );
        await p.goto(process.env.APP_URL || "http://127.0.0.1:5184");
        await p.evaluate(async () => {
          await navigator.serviceWorker.ready;
        });
        const tap = async (s) =>
          p.locator(s).first()[width < 760 ? "tap" : "click"]();
        const photo = async (name) => {
          if (process.env.PREVIEW && pt && [320, 1366].includes(width))
            await p.screenshot({
              path: process.env.PREVIEW + "/" + name + width + ".png",
              fullPage: true,
            });
        };
        const prep = "nav button:last-child",
          cart = ".subnav button:first-child",
          cook = ".subnav button:last-child",
          row = '[data-food="Frango cozido"]',
          item = ".food-stage:first-child .cook-now";
        await tap(prep);
        await tap(cook);
        await p.locator(".prep-period [data-slot=accordion-trigger]").click();
        const full = p.locator(".full-week");
        const bg = () =>
          full.evaluate(async (el) => {
            await Promise.all(el.getAnimations().map((a) => a.finished));
            return getComputedStyle(el).backgroundColor;
          });
        const initial = await bg();
        assert.equal(await full.getAttribute("aria-pressed"), "false");
        await tap(".full-week");
        assert.notEqual(await bg(), initial);
        assert.ok(
          await p
            .locator(".prep-controls")
            .evaluate(
              (el) =>
                getComputedStyle(el).padding === "0px" &&
                getComputedStyle(el).borderTopWidth === "0px",
            ),
        );
        await tap(".prep-dates button:last-child");
        assert.equal(await bg(), initial);
        await tap(".prep-dates button:last-child");
        assert.equal(await full.getAttribute("aria-pressed"), "true");
        assert.equal(await p.locator(".box").count(), 3);
        const dimensions = await p
          .locator(".cook-now")
          .evaluateAll((bs) =>
            bs.map((b) => [
              b.offsetWidth,
              b.offsetHeight,
              b.scrollWidth - b.clientWidth,
            ]),
          );
        assert.ok(
          dimensions.every(([w, h, overflow]) => h >= 48 && overflow <= 1),
        );
        console.log("prep", width, pt, dimensions[0]);
        await photo("prep");
        const firstRow = p.locator(".food-stage").first();
        const rect = await firstRow.boundingBox();
        await firstRow.click({ position: { x: rect.width - 3, y: 2 } });
        await tap(".cook-actions button");

        const chickenButton = p
          .locator(".food-stage .cook-now")
          .filter({ hasText: /Frango cozido|Cooked chicken/i });
        await chickenButton.click();
        assert.equal(await p.locator(".cook-body section p").count(), 3);
        assert.equal(await p.locator(".cook-body section").count(), 2);
        assert.equal(
          await p.locator(".cook-body h2").innerText(),
          total + " g",
        );
        assert.ok(
          await p
            .locator(".cook-actions button")
            .evaluateAll((bs) =>
              bs.every((b) => b.offsetHeight >= 48 && b.offsetWidth <= 160),
            ),
        );
        await photo("cook");
        await tap(".cook-actions button:last-child");
        assert.equal(await chickenButton.getAttribute("data-done"), "true");
        await tap(".recipe-stage .cook-now");
        assert.ok((await p.locator(".cook-body li").count()) >= 1);
        await tap(".cook-actions button");
        await p.reload();
        await tap(prep);
        await tap(cook);
        assert.equal(await chickenButton.getAttribute("data-done"), "true");
        await tap(".choose-prep [data-slot=accordion-trigger]");
        const one = ".prep-calendar button";
        assert.equal(await p.locator(one).count(), 3);
        await tap(".choice-tools button:last-child");
        assert.ok(await p.locator(".choice-list").isVisible());
        await tap(".choice-tools button:last-child");
        await tap(one);
        assert.equal(await chickenButton.getAttribute("data-done"), "false");
        assert.equal(await p.locator(".box").count(), 2);
        await tap(cart);
        await tap(".choose-prep [data-slot=accordion-trigger]");
        await tap(row + " label");
        assert.ok(await p.locator(row + " input").isChecked());
        await tap(one);
        assert.ok(await p.locator(row + " .more").isVisible());
        const extra = await p.locator(row + " .more").innerText();
        await tap(".choose-prep [data-slot=accordion-trigger]");
        await tap(row + " summary");
        assert.equal(await p.locator(row + " details p").count(), 3);
        assert.ok(
          await p
            .locator('[data-dept="1"] legend input')
            .evaluate((b) => b.indeterminate),
        );
        assert.equal(await p.locator(row + " input").isChecked(), false);
        const checkAlign = async () => {
          const drift = await p.locator(".buy-row").evaluateAll((rows) =>
            rows.map((row) => {
              const centers = [
                "input",
                "label > span",
                "label b",
                "summary svg",
              ].map((s) => {
                const box = row.querySelector(s).getBoundingClientRect();
                return box.top + box.height / 2;
              });
              return Math.max(...centers) - Math.min(...centers);
            }),
          );
          assert.ok(
            drift.every((d) => d <= 1),
            JSON.stringify(drift),
          );
        };
        await checkAlign();
        await photo("market");
        await tap(row + " summary");
        await checkAlign();
        await tap(row + " label");
        assert.equal(
          await p
            .locator(row + " label span")
            .evaluate((e) => getComputedStyle(e).textDecorationLine),
          "line-through",
        );
        await p.reload();
        await tap(prep);
        await tap(cart);
        assert.ok(await p.locator(row + " input").isChecked());
        const group = '.cart-grid [data-dept="0"]',
          header = group + " legend input";
        const single = group + " .buy-row";
        const items = p.locator(group + " .buy-row input");
        assert.ok(
          await p
            .locator(".cart-grid label")
            .evaluateAll((labels) =>
              labels.every(
                (l) =>
                  l.scrollWidth <= l.clientWidth + 1 &&
                  l.offsetHeight >= 36 &&
                  l.querySelector("input").offsetWidth === 14,
              ),
            ),
        );
        const insets = await p
          .locator(".cart-grid input")
          .evaluateAll((els) =>
            els.map(
              (el) =>
                el.getBoundingClientRect().left -
                el.closest("fieldset").getBoundingClientRect().left,
            ),
          );
        assert.ok(
          insets.every((x) => Math.abs(x - (width < 600 ? 8 : 12)) < 1),
          JSON.stringify(insets),
        );
        assert.ok(
          (await p.locator(".market-tools button").first().boundingBox())
            .width >= 56,
        );
        assert.ok((await p.locator(".unit-estimate").count()) > 0);
        assert.ok(
          await p.locator(".unit-estimate").evaluateAll((els) =>
            els.every((e) => {
              const b = e.parentElement;
              const range = document.createRange();
              range.selectNodeContents(
                b.firstChild.textContent.trim()
                  ? b.firstChild
                  : b.childNodes[1],
              );
              const text = range.getBoundingClientRect();
              return (
                getComputedStyle(e).fontSize === getComputedStyle(b).fontSize &&
                e.getBoundingClientRect().right < text.left &&
                Math.abs(text.top - e.getBoundingClientRect().top) < 5
              );
            }),
          ),
        );
        const icon = p.locator(single + " summary svg").first();
        await p.mouse.move(1, 1);
        await p.waitForTimeout(200);
        assert.equal(
          await icon.evaluate((e) => getComputedStyle(e).opacity),
          "0.3",
        );
        await p
          .locator(single + " summary")
          .first()
          .focus();
        await p.waitForTimeout(200);
        assert.equal(
          await icon.evaluate((e) => getComputedStyle(e).opacity),
          "1",
        );
        await p.keyboard.press("Enter");
        assert.equal(await items.first().isChecked(), false);
        await p.keyboard.press("Enter");
        await tap(single + " label");
        assert.ok(await p.locator(header).evaluate((b) => b.indeterminate));
        await tap(group + " legend label");
        assert.ok(await items.evaluateAll((bs) => bs.every((b) => b.checked)));
        await p.reload();
        await tap(prep);
        await tap(cart);
        assert.ok(await p.locator(header).isChecked());
        await p.locator(header).press("Space");
        assert.ok(await items.evaluateAll((bs) => bs.every((b) => !b.checked)));
        assert.ok(await p.locator(row + " input").isChecked());
        await tap(".market-tools button:last-child");
        await tap(group + " legend label");
        assert.equal(await p.locator(group).count(), 0);
        await tap(".market-tools button:first-child");
        await tap(group + " legend label");
        await tap(".market-tools button:last-child");

        assert.equal(await p.locator(row).count(), 0);
        const n = await p.locator(".buy-row").count();
        for (let i = 0; i < n; i++) await tap(".buy-row label");
        await tap(".market-done button");
        await tap(row + " label");
        assert.equal(await p.locator(".market-done").count(), 0);
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        console.log(width, pt, total, extra, n + 1, "OK");
        await p.close();
      }
    }),
  );
} finally {
  await browser.close();
}
