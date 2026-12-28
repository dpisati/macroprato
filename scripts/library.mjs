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
              profile: { ...demo, risk: 0 },
              calendar: {},
              pt,
            }),
          );
        },
        { pt, demo },
      );
      await p.reload();
      await click(".myprofile");
      await click(".bmi-link");
      await p.locator("[name=weight]").waitFor();
      await photo("nutrition");
      if (width < 600) {
        const h = await p
          .locator(".nutrition-fields input,.nutrition-fields [data-ui=select]")
          .evaluateAll((nodes) => nodes.map((n) => n.offsetHeight));
        assert.ok(
          h.every((x) => x === 34),
          JSON.stringify(h),
        );
      }
      await p.keyboard.press("Escape");

      await click(".date-select");
      await click(".next-week");
      await click("nav button:nth-child(2)");
      assert.ok(
        (await p.locator(".finder-row label").boundingBox()).width <= 480,
      );
      const fieldHeights = await p
        .locator(".finder-row > :is(button,label)")
        .evaluateAll((els) =>
          els.map((el) => el.getBoundingClientRect().height),
        );
      assert.deepEqual(fieldHeights, Array(3).fill(width < 761 ? 42 : 40));
      await click(".filter-toggle");
      const [field, mode] = await Promise.all(
        [".filter-rule input", ".filter-rule .match-mode"].map((s) =>
          p.locator(s).boundingBox(),
        ),
      );
      assert.ok(
        field.x + field.width < mode.x &&
          Math.abs(field.y + field.height / 2 - mode.y - mode.height / 2) < 1 &&
          mode.x + mode.width <= width,
      );
      const tags = p.locator("#recipe-filters .chips button");
      for (const name of [/^(Rice|Arroz)$/, /^(Lentils|Lentilha)$/])
        await tags.filter({ hasText: name }).click();
      const count = () => p.locator(".library article").count();
      assert.equal(
        await p
          .locator(".match-mode button:last-child")
          .getAttribute("aria-pressed"),
        "true",
      );
      const either = await count();
      await click(".match-mode button:first-child");
      const both = await count();
      console.log(width, pt, { both, either });
      assert.ok(both > 0 && either > both);
      await click(".match-mode button:first-child");
      assert.equal(await count(), both);
      await click(".apply-filters");
      await click(".reset-search");
      await click(".multi-select");
      const choices = p.locator(".multi-options [role=menuitemcheckbox]");
      await choices.nth(1).click();
      await choices.nth(2).click();
      assert.equal(
        await p.locator(".multi-options [aria-checked=true]").count(),
        2,
      );
      await click(".multi-options [role=menuitem]");
      await click(".filter-toggle");
      const pills = p.locator("#recipe-filters .chips button");
      assert.equal(
        await p
          .locator(".match-mode button:last-child")
          .getAttribute("aria-pressed"),
        "true",
      );
      const all = await pills.allTextContents();
      for (const name of [/Panquecas|Pancakes/, /^Banana$/]) {
        await pills.filter({ hasText: name }).first().click();
        assert.deepEqual(await pills.allTextContents(), all);
      }
      await click(".apply-filters");
      await photo("filtered");
      await click(".schedule-add");
      await click('.add-recipe [data-ui="date-field"]');
      const picker = p.locator(".date-dialog");
      const header = picker.locator(".spread").first();
      assert.equal(
        await header.evaluate((e) => getComputedStyle(e).paddingTop),
        "12px",
      );
      assert.equal(
        await picker.evaluate((e) => getComputedStyle(e).paddingTop),
        "0px",
      );
      await click(".date-dialog .ui-close");
      const slots = p.locator(".add-recipe fieldset input");
      await slots.nth(0).check();
      await slots.nth(1).check();
      await photo("footer");
      const [cancel, save] = await p
        .locator(".add-recipe .identity-actions button")
        .evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().toJSON()));
      assert.equal(save.left - cancel.right, 10);
      assert.equal(cancel.height, save.height);
      assert.equal(cancel.top, save.top);
      assert.ok(
        Math.abs(
          save.right -
            (await p
              .locator(".add-recipe")
              .evaluate((el) => el.getBoundingClientRect().right)),
        ) < 1,
      );
      await click(".add-recipe .identity-actions button:last-child");
      await p.locator(".meal strong").first().waitFor();
      await p.reload();
      await p.locator(".meal strong").first().waitFor();
      assert.equal(await p.locator(".meal strong").count(), 2);
      await photo("added");
      const diff = await p.locator(".meal strong").evaluateAll((nodes) =>
        nodes.map((n) => {
          const center = (el) =>
            el.getBoundingClientRect().top +
            el.getBoundingClientRect().height / 2;
          return Math.abs(
            center(n) -
              center(
                n
                  .closest("article")
                  .querySelector(
                    innerWidth >= 1000 ? ".row-actions" : ".more-meal svg",
                  ),
              ),
          );
        }),
      );
      console.log(width, pt, diff);
      assert.ok(diff.every((x) => x < 2));
      await p.close();
    }
  }
} finally {
  await b.close();
}
