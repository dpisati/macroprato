import { chooseOption } from "./choose.mjs";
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
      const heights = await p
        .locator(".filterbox [data-ui=recipe-search], .swap-controls > button")
        .evaluateAll((els) =>
          els.map((el) => el.getBoundingClientRect().height),
        );
      assert.deepEqual(heights, Array(4).fill(width < 761 ? 42 : 40));
      assert.deepEqual(
        await p
          .locator(
            ".filterbox :is([data-ui=recipe-search], .multi-select,select)",
          )
          .evaluateAll((els) =>
            els.map((e) => getComputedStyle(e).backgroundColor),
          ),
        Array(3).fill("rgb(255, 255, 255)"),
      );
      assert.ok(
        (await p.locator(".filterbox b").first().innerText()).includes(
          pt ? "Onívora" : "Omnivore",
        ),
      );
      await p.locator(".dialog").evaluate((e) => (e.scrollTop = 550));
      await p.waitForTimeout(150);
      const head = await p.locator(".dialog > .spread").first().boundingBox();
      const box = await input.boundingBox();
      assert.ok(
        box.y >= head.y + head.height && box.y < head.y + head.height + 70,
        JSON.stringify({ head, box }),
      );
      await tap(".diet-edit");
      await chooseOption(p.locator("[data-ui=select][name=diet]"), "4");
      await tap(".profile-actions button[type=submit]");
      await p.locator(".daily-card .add").nth(1).click();
      await p.locator(".diet-edit").waitFor();
      assert.match(
        await p.locator(".diet-edit").innerText(),
        /No red meat|Sem carne vermelha/,
      );
      await tap(".diet-edit");
      await chooseOption(p.locator("[data-ui=select][name=diet]"), "0");
      await tap(".profile-actions button[type=submit]");
      await p.locator(".daily-card .add").nth(1).click();
      await input.fill("frango desfiado com batatas inglesas");
      assert.equal(await items.count(), 1);
      await input.fill("frango batata");
      assert.ok((await items.count()) > 0);
      await tap(".favorites-only");
      assert.equal(await items.count(), 1);
      await input.fill("notarecipe");
      assert.equal(await items.count(), 0);
      await tap(".filterbox .link");
      assert.equal(await input.inputValue(), "");
      assert.equal(await items.count(), 142);
      for (const menu of await p
        .locator(".swap-controls .multi-select")
        .all()) {
        await menu.click();
        const options = p.locator(".multi-options [role=menuitemcheckbox]");
        await options.first().click();
        assert.equal(
          await p.locator(".multi-options [aria-checked=true]").count(),
          await options.count(),
        );
        assert.equal(await items.count(), 142);
        await options.first().click();
        await tap(".multi-options [role=menuitem]");
      }
      await input.fill("SHREDDED chicken");
      await tap(".dialog .library article button");
      if (width < 1000) await tap(".more-meal");
      await tap(".switch-meal:visible");
      const start = await input.boundingBox();
      await input.fill("tilapia");
      const end = await input.boundingBox();
      assert.ok((await p.locator(".dialog").boundingBox()).height >= 730);
      if (width < 600) {
        assert.ok(Math.abs(start.y - end.y) < 1);
        assert.ok((await p.locator(".dialog").boundingBox()).y < 25);
      }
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
      await tap("nav button:nth-child(2)");
      await input.waitFor();
      await p.evaluate(() => window.scrollTo(0, 650));
      await p.waitForTimeout(200);
      const pos = await input.boundingBox();
      assert.deepEqual(
        await p
          .locator(
            ".finder-row :is([data-ui=recipe-search],.multi-select,.filter-toggle)",
          )
          .evaluateAll((els) =>
            els.map((e) => getComputedStyle(e).backgroundColor),
          ),
        Array(3).fill("rgb(255, 255, 255)"),
      );
      const bar = await p.locator("header").first().boundingBox();
      assert.ok(
        bar.y === 0 && pos.y >= bar.height && pos.y < bar.height + 30,
        JSON.stringify({ bar, pos }),
      );
      await input.fill("tilapia");
      assert.ok((await p.locator(".library article").count()) > 0);
      console.log(width, pt, "OK");
      await p.close();
    }
} finally {
  await b.close();
}
