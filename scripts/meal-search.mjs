import assert from "node:assert/strict";
import { chromium } from "playwright";
import { demo } from "../src/plan.ts";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 1366])
    for (const pt of [false, true]) {
      const p = await b.newPage({
        viewport: { width, height: 800 },
        isMobile: width < 600,
        hasTouch: width < 600,
      });
      p.setDefaultTimeout(5000);
      await p.addInitScript(
        (data) => localStorage.setItem("plateplan.v1", JSON.stringify(data)),
        { pt, profile: demo, calendar: {}, favs: [48] },
      );
      await p.goto("http://127.0.0.1:5184/");
      await p.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      const tap = async (s) => p.locator(s).first().click();
      await p.locator(".daily-card .add").nth(1).click();
      const input = p.getByRole("searchbox"),
        items = p.locator(".dialog .library article");
      await input.waitFor();
      assert.ok(
        (await p.locator(".filterbox b").first().innerText()).includes(
          pt ? "Onívora" : "Omnivore",
        ),
      );
      await input.fill("frango batata");
      assert.ok((await items.count()) > 0);
      await tap(".favorites-only");
      assert.equal(await items.count(), 1);
      await input.fill("notarecipe");
      assert.equal(await items.count(), 0);
      await tap(".filterbox .link");
      assert.equal(await input.inputValue(), "");
      assert.equal(await items.count(), 77);
      await input.fill("SHREDDED chicken");
      await tap(".dialog .library article button");
      await tap(".more-meal");
      await tap(".switch-meal");
      await input.fill("tilapia");
      assert.ok((await items.count()) > 0);
      assert.ok(
        await p
          .locator(".dialog")
          .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
      );
      if (process.env.PREVIEW && width === 320)
        await p.screenshot({
          path: process.env.PREVIEW + "/search" + pt + ".png",
        });
      await tap(".dialog .library article button");
      assert.match(await p.locator(".dish-title").innerText(), /til[aá]pia/i);
      console.log(width, pt, "OK");
      await p.close();
    }
} finally {
  await b.close();
}
