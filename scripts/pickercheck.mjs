import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [320, 375, 390, 430, 1366].map(async (width) => {
      const p = await b.newPage({
        viewport: { width, height: 768 },
        isMobile: width < 761,
        hasTouch: width < 761,
      });
      await p.goto(process.env.APP_URL || "http://127.0.0.1:5184");
      await p.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await p.locator(".date-select").waitFor();
      for (const lang of ["en", "pt"]) {
        if (lang === "pt") {
          await p.locator(".myprofile").click();
          await p.locator("select[name=language]").selectOption(lang);
          await p.locator(".identity-actions [type=submit]").click();
        }
        for (const i of [0, 1]) {
          await p.locator(".view-switch button").nth(i).click();
          assert.equal(
            await p.locator(".date-chevron").isVisible(),
            width > 760,
          );
          assert.equal(
            await p
              .locator(".date-chevron")
              .evaluate((e) => e.offsetWidth === 0),
            width <= 760,
          );
          const date = p.locator(".date-select");
          const before = await date.getAttribute("aria-label");
          await p.locator(".calnav>button").first().click();
          assert.notEqual(await date.getAttribute("aria-label"), before);
          await p.locator(".calnav>button").nth(2).click();
          assert.equal(await date.getAttribute("aria-label"), before);
          await date.click();
          await p
            .locator(
              i
                ? "button.pickrow[aria-pressed=true]"
                : ".pickrow button[aria-pressed=true]",
            )
            .click();
          assert.equal(await date.getAttribute("aria-label"), before);
        }
      }
      console.log(width, "OK");
      await p.close();
    }),
  );
} finally {
  await b.close();
}
