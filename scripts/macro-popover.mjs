import assert from "node:assert/strict";
import { chromium } from "playwright";
import { demo } from "../src/plan.ts";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (let width of [1440, 1024, 390, 320]) {
    const p = await b.newPage({
      viewport: {
        width,
        height: width === 1024 ? 640 : width === 320 ? 540 : 870,
      },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4500);
    await p.addInitScript(
      (d) => {
        if (window === top)
          localStorage.setItem("plateplan.v1", JSON.stringify(d));
      },
      { profile: demo, pt: width !== 1024, calendar: {}, favs: [], swaps: {} },
    );
    await p.goto(process.env.BASE_URL || "http://127.0.0.1:5184", {
      timeout: 30000,
    });
    await p.click(".myprofile");
    await p.click(".nutrition-link");
    await p.waitForSelector(".macro-pie");
    await p.waitForTimeout(230);
    const dims = () =>
      p.evaluate(() =>
        [
          ...document.querySelectorAll(
            ".nutrition-fields,.daily-preview,.macro-chart,.profile-actions",
          ),
        ].map((e) => {
          const r = e.getBoundingClientRect();
          return [r.x, r.y, r.width, r.height, e.scrollHeight];
        }),
      );
    for (const i of [0, 1, 2]) {
      const row = p.locator(".macro-chart dt button").nth(i);
      await row.scrollIntoViewIfNeeded();
      await row.hover();
      assert.equal(
        await p.locator(".macro-chart circle[data-highlight=true]").count(),
        1,
      );
      const before = await dims();
      await row.click();
      await p.waitForSelector("#split-percent");
      await p.waitForTimeout(200);
      const editor = p.locator(".split-editor");
      const rect = await editor.boundingBox();
      assert(
        rect.x >= 0 &&
          rect.y >= 0 &&
          rect.x + rect.width <= width + 1 &&
          rect.y + rect.height <= p.viewportSize().height + 1,
      );
      await p.fill("#split-percent", "17");
      await p.waitForTimeout(120);
      assert.deepEqual(await dims(), before);
      await p.keyboard.press("Escape");
      await p.waitForSelector("#split-percent", { state: "hidden" });
      await p.waitForSelector(".macro-chart");
      await row
        .evaluate((el) => el === document.activeElement)
        .then(async (ok) => {
          if (!ok) await p.waitForSelector(".macro-chart dt button:focus");
        });
      assert.ok(await row.evaluate((el) => el === document.activeElement));
    }
    const pie = p.locator(".macro-pie");
    await pie.scrollIntoViewIfNeeded();
    const r = await pie.boundingBox();
    await p.mouse.move(r.x + 0.64 * r.width, r.y + 0.08 * r.width);
    await p.waitForTimeout(240);
    assert.equal(
      await p.locator(".macro-chart circle[data-highlight=true]").count(),
      1,
    );
    await p.mouse.click(r.x + 0.64 * r.width, r.y + 0.08 * r.width);
    await p.fill("#split-percent", "19");
    await p.click(".split-actions button:last-child");
    await p.waitForSelector(".derived-protein");
    console.log(width, "macro popover ok");
    await p.close();
  }
} finally {
  await b.close();
}
