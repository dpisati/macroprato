import { chooseOption } from "./choose.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [320, 390, 1366].map(async (width) => {
      const p = await browser.newPage({
        viewport: { width, height: 768 },
        reducedMotion: "reduce",
        isMobile: width < 760,
        hasTouch: width < 760,
      });
      p.setDefaultTimeout(5500);
      await p.goto(process.env.APP_URL || "http://127.0.0.1:5184");
      await p.getByRole("button", { name: "Skip", exact: true }).click();
      await p.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      const click = (s) => p.locator(s).first().click();
      const config = ".settings-link",
        save = ".identity-actions [type=submit]",
        weekly = "[name=snacks]";
      const store = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("plateplan.v1")));
      const shot = async (name) => {
        if (process.env.PREVIEW)
          await p.screenshot({
            path: process.env.PREVIEW + "/" + name + width + ".png",
          });
      };
      for (const pt of [false, true]) {
        await click(config);
        if (pt) {
          await p
            .getByRole("button", { name: "Português", exact: true })
            .click();
          await click(save);
          await click(config);
        }
        const bar = () => p.locator(".settings-tabs").boundingBox();
        const initial = await bar();
        if (pt) await shot("general");
        await click("#tab-2");
        assert.equal(initial.width, (await bar()).width);
        const box = await p.locator(".profile-dialog").boundingBox();
        assert.ok(
          Math.abs(box.y + box.height / 2 - 384) < 1,
          JSON.stringify(box),
        );
        await chooseOption(p.locator("[name=risk]"), "0");
        if (pt) await shot("health");
        await click("#tab-1");
        const prev = await p.locator(weekly).getAttribute("value");
        assert.equal(prev, pt ? "" : "1");
        const n = pt ? 28 : 23;
        const apply = async () => {
          await chooseOption(p.locator(weekly), pt ? "1" : "0");
          if (!pt) {
            for (const i of [5, 6])
              await chooseOption(p.locator("[name=snack-" + i + "]"), "1");
          }
        };

        await apply();
        if (pt) await shot("food");
        await click(".profile-dialog .ui-close");
        await click(config);
        await click("#tab-1");
        assert.equal(
          await p.locator(weekly).getAttribute("value"),
          pt ? "1" : "",
        );
        await apply();
        await click("#tab-2");
        await chooseOption(p.locator("[name=risk]"), "0");
        await click("#tab-0");
        await click(".settings-profile");
        assert.equal(await p.locator("[role=dialog]").count(), 1);
        await p.fill("input[name=weight]", "75");
        await p.fill("input[name=height]", "175");
        await p.fill("input[name=age]", "30");
        await click(".profile-actions [type=submit]");
        await p.locator(".profile-dialog").waitFor({ state: "hidden" });
        await click(config);
        await p.locator(".settings-tabs").waitFor();
        await click("#tab-1");
        assert.equal(
          await p.locator(weekly).getAttribute("value"),
          pt ? "1" : "",
        );
        const dist = await p
          .locator(".distribution [data-ui=select]")
          .evaluateAll((a) => a.slice(0,7).map((s,i) => Number(s.value)+Number(a[i+7].value)));
        assert.deepEqual(
          dist.map(Number),
          pt ? [4, 4, 4, 4, 4, 4, 4] : [3, 3, 3, 3, 3, 4, 4],
        );
        assert.equal(
          dist.reduce((a, b) => a + Number(b), 0),
          n,
        );
        await click("#tab-0");
        await click(".settings-profile");
        await p.keyboard.press("Escape");
        await click("#tab-1");
        assert.equal(
          await p.locator(weekly).getAttribute("value"),
          pt ? "1" : "",
        );
        await click(save);
        await p.reload();
        await p.locator(".plan").waitFor();
        assert.equal((await store()).profile.weekly, n);
        await click(".date-select");
        await click(".next-week");
        await click(".view-switch button:first-child");
        assert.equal(await p.locator(".tile").count(), n);
        {
          await click(".fill");
          await p.click('[data-fill="variety"]');
        }
        assert.equal(await p.locator(".tile:not(.vacant)").count(), n);
        await click(".view-switch button:last-child");
        for (let i = 0; i < 7; i++) {
          await click(".days button:nth-child(" + (i + 1) + ")");
          assert.equal(await p.locator(".meal").count(), Number(dist[i]));
        }
        console.log(width, pt, n, dist.join(","), "OK");
      }
      await p.close();
    }),
  );
} finally {
  await browser.close();
}
