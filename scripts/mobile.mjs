import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 375, 390, 430, 768, 820, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: width >= 768 ? 900 : 780 },
      isMobile: width < 1000,
      hasTouch: width < 1000,
    });
    p.setDefaultTimeout(6000);
    await p.goto(process.env.APP_URL || "http://127.0.0.1:5184");
    await p.getByRole("button", { name: "Skip", exact: true }).click();
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await p.locator(".date-select").waitFor();
    const manifest = await p.evaluate(async () =>
      (await fetch(document.querySelector("link[rel=manifest]").href)).json(),
    );
    assert.equal(manifest.name, "MealMate");
    assert.equal(manifest.display, "standalone");
    assert.ok(
      await p.evaluate(() => navigator.serviceWorker.controller !== null),
    );
    for (const lang of ["en", "pt"]) {
      const tap = async (s) => p.locator(s).first().click();
      const check = async (step) => {
        const size = await p.evaluate(() => [
          document.documentElement.scrollWidth,
          window.innerWidth,
          ...Array.from(
            document.querySelectorAll(
              ".profile-body,.dialog,.prep,.matrix,.toolbar,.search-panel,.cart,.quick-actions",
            ),
          ).map((a) => a.scrollWidth - a.clientWidth),
        ]);
        assert.ok(
          size[0] <= size[1] && size.slice(2).every((v) => v <= 1),
          JSON.stringify({ step, width, lang, size }),
        );
        if (
          process.env.PREVIEW &&
          [320, 390, 768].includes(width) &&
          lang === "pt"
        )
          await p.screenshot({
            path: process.env.PREVIEW + "/" + width + step + ".png",
          });
      };
      if (lang === "pt") {
        await tap(".settings-link");
        await p.getByRole("button", {name:"Português",exact:true}).click();
        await tap(".identity-actions [type=submit]");
      }
      await tap("nav button");
      if (lang === "en") {
        assert.equal(await p.locator(".meal").count(), 0);
        {
          await tap(".fill");
          await p.click('[data-fill="variety"]');
        }
      }
      await check("overview");
      assert.equal(await p.locator(".notice").count(), 0);
      assert.ok(await p.locator(".myprofile").isVisible());
      if (width < 761) {
        const summary = await p.locator(".summary").boundingBox(),
          card = await p.locator(".daily-card").boundingBox();
        assert.ok(
          summary.y >= card.y + card.height - 1 &&
            summary.y < card.y + card.height + 20,
        );
      }
      if (width < 761) {
        const sizes = await p
          .locator(".days button")
          .evaluateAll((nodes) =>
            nodes.map((n) => [n.offsetWidth, n.offsetHeight]),
          );
        assert.equal(sizes.length, 7);
        assert.ok(sizes.every(([w, h]) => w >= 40 && h >= 48));
        console.log("day strip", width, lang, sizes[0]);
      }
      await tap(".view-switch button:first-child");
      await check("grid");
      const columns = await p
        .locator(".matrix thead th")
        .evaluateAll((nodes) =>
          nodes.map((n) => n.getBoundingClientRect().width),
        );
      if (width < 761)
        assert.ok(columns[0] <= 1 && columns.slice(1).every((w) => w >= 34));
      await tap(".date-select");
      await check("picker");
      await tap(".dialog>div:first-child button");
      await tap(".view-switch button:last-child");
      await tap(".myprofile");
      await p.waitForTimeout(250);
      await check("identity");
      if (width < 761) {
        const buttons = await p
          .locator(".identity-actions button")
          .evaluateAll((nodes) =>
            nodes.map((b) => [b.offsetWidth, b.offsetHeight]),
          );
        assert.deepEqual(buttons[0], buttons[1]);
        console.log("buttons", width, lang, buttons);
      }

      await tap(".nutrition-link");
      await check("nutrition");
      await tap(".dialog>div:first-child button");
      await tap("nav button:nth-child(2)");
      await check("recipes");
      await tap(".library article button");
      await check("recipe");
      await tap(".dialog>div:first-child button");
      await tap("nav button:nth-child(4)");
      await tap(".subnav button:last-child");
      await check("prep");
      await tap(".subnav button:first-child");
      await p.locator(".cart").waitFor();
      await check("cart");
      console.log(width, lang, "OK");
    }
    await p.close();
  }
} finally {
  await browser.close();
}
