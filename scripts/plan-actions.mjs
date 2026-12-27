import { chromium } from "playwright";
import { demo } from "../src/plan.ts";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const pt of [true, false])
    for (const width of [320, 390, 768, 1366]) {
      const p = await b.newPage({
        viewport: { width, height: 820 },
        locale: !pt ? "en-US" : "pt-BR",
        reducedMotion: "reduce",
      });
      p.setDefaultTimeout(4000);
      p.on("pageerror", (e) => console.log(e.message));
      await p.addInitScript(
        (d) => {
          if (window === top && !localStorage.getItem("plateplan.v1"))
            localStorage.setItem("plateplan.v1", JSON.stringify(d));
        },
        {
          dark: width === 390 || width === 1366,
          profile: demo,
          calendar: {},
          favs: [0, 7, 12],
          pt: pt,
        },
      );
      await p.goto("http://127.0.0.1:5184/");
      const click = (s) => p.click(s);

      await click(".date-select");
      await click(".next-week");
      await click("button.fill");
      await click("[data-fill=variety]");
      await click(".view-switch button:first-child");
      await p.waitForSelector(".matrix");
      await p.waitForTimeout(200);
      const rects = await p
        .locator(".week-tools button")
        .evaluateAll((es) =>
          es.map((e) => [
            e.offsetWidth,
            e.offsetHeight,
            e.offsetTop,
            e.scrollWidth - e.clientWidth,
            e.scrollHeight - e.clientHeight,
          ]),
        );
      console.log(pt, width, rects);
      assert.equal(rects.length, 3);
      for (const [i, n] of rects.entries()) {
        assert.ok(
          Math.abs(n[0] - rects[0][0]) <= 1 &&
            n[1] === rects[0][1] &&
            n[2] === rects[0][2] &&
            n[3] <= 1 &&
            n[4] <= 1,
        );
      }
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );

      await p.locator(".week-tools .fill").click();
      await p.locator("[data-fill=variety]").click();
      const pies = p.locator(".week-pie");
      assert.equal(await pies.count(), 7);
      const calorieBoxes = () =>
        p
          .locator(
            ".week-disc, .week-calories, .week-calories span, .week-calories small",
          )
          .evaluateAll((nodes) =>
            nodes.map((node) => {
              const r = node.getBoundingClientRect();
              return [r.x, r.y + scrollY, r.width, r.height];
            }),
          );
      const planned = await calorieBoxes();
      assert.equal(planned.length, 28);
      await click(".week-modes button:last-child");
      assert.deepEqual(await calorieBoxes(), planned);
      await click(".week-modes button:first-child");
      assert.deepEqual(await calorieBoxes(), planned);
      for (const i of [0, 6]) {
        const pie = pies.nth(i);
        await pie.hover();
        const tip = p.locator(".week-breakdown");
        await tip.waitFor();
        const box = await tip.boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width);
        assert.equal(
          (await tip.innerText())
            .match(/\d+%/g)
            .reduce((n, s) => n + parseInt(s), 0),
          100,
        );
        await pie.focus();
        await p.keyboard.press("Escape");
        assert.equal(await tip.count(), 0);
      }
      assert.equal(
        await p.locator(".peek .row-actions button:visible").count(),
        width >= 1000 ? 5 : 0,
      );
      assert.equal(
        await p.locator(".peek .more-meal:visible").count(),
        width >= 1000 ? 0 : 1,
      );
      await p.close();
    }
} finally {
  await b.close();
}
