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
      await p.keyboard.press("Escape");

      await click(".date-select");
      await click(".next-week");
      await click(".days button:nth-child(2)");
      await photo("empty");
      {
        await click(".fill");
        await p.click('[data-fill="variety"]');
      }
      const titles = () => p.locator(".dish-title").allTextContents();
      const tue = await titles();
      assert.equal(tue.length, 4);
      await click(".days button:nth-child(5)");
      await click(".repeat-from");
      assert.equal(await p.locator(".source-grid button").count(), 7);
      await click(".source-grid button:nth-child(2)");
      assert.equal(await p.locator(".copy-preview li").count(), 4);
      await photo("copy");
      await click(".copy .profile-actions button:last-child");
      await p.reload();
      await p.locator(".dish-title").first().waitFor();
      assert.deepEqual(await titles(), tue);
      const sw = p.locator(".total-switch");
      const sizes = await sw.evaluate((el) => [
        el.clientWidth,
        el.parentElement.clientWidth,
        ...Array.from(el.children, (x) => x.offsetWidth),
      ]);
      assert.equal(sizes[0], sizes[1]);
      assert.equal(sizes[2], sizes[3]);
      for (const selector of [
        ".days button[aria-pressed=true]",
        ".days button[aria-pressed=false]",
        ".total-switch button[aria-pressed=true]",
        ".total-switch button[aria-pressed=false]",
      ]) {
        const el = p.locator(selector).first();
        await el.hover();
        await el.focus();
        const ratios = await el.evaluate((node) => {
          const lum = (c) =>
            c
              .match(/\d+/g)
              .slice(0, 3)
              .map((x) => Number(x) / 255)
              .map((x) =>
                x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4,
              )
              .reduce((a, b, i) => a + b * [0.2126, 0.7152, 0.0722][i], 0) +
            0.05;
          let bg = node;
          while (getComputedStyle(bg).backgroundColor === "rgba(0, 0, 0, 0)")
            bg = bg.parentElement;
          const L = lum(getComputedStyle(bg).backgroundColor);
          return [node, ...node.querySelectorAll("b")].map((n) => {
            let v = lum(getComputedStyle(n).color);
            return Math.max(L / v, v / L);
          });
        });
        assert.ok(
          Math.min(...ratios) >= 4.5,
          JSON.stringify({ selector, ratios }),
        );
      }
      await click("nav button:nth-child(3)");
      await p.locator("[data-ui=empty]").waitFor();
      const centers = await p
        .locator("[data-ui=empty] > *")
        .evaluateAll((els) =>
          els.map((el) => {
            const r = el.getBoundingClientRect();
            return r.left + r.width / 2;
          }),
        );
      assert.equal(centers.length, 4);
      assert.ok(
        Math.max(...centers) - Math.min(...centers) < 1,
        JSON.stringify(centers),
      );
      await photo("favorites");
      await click("nav button:nth-child(2)");
      await p.waitForFunction(() => !!navigator.serviceWorker.controller);
      await p.context().setOffline(true);
      const photos = await p.evaluate(async () => {
        const imgs = Array.from(document.querySelectorAll(".library img"));
        await Promise.all(
          imgs.map((i) => {
            i.loading = "eager";
            return i.decode();
          }),
        );
        return new Set(imgs.map((i) => i.src)).size;
      });
      assert.equal(photos, 142);
      await click(".library article button");
      await click(".source-line .info-trigger");
      await p.locator(".help-panel a").first().waitFor();
      await p.keyboard.press("Escape");
      await p.locator(".ingredient-table").waitFor();
      console.log(width, pt, sizes, photos, "OK");
      await p.close();
    }
  }
} finally {
  await b.close();
}
