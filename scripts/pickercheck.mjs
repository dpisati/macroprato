import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [320, 375, 390, 430, 768, 1024, 1366].map(async (width) => {
      const p = await b.newPage({
        viewport: { width, height: 768 },
        isMobile: width < 761,
        hasTouch: width < 761,
      });
      await p.goto(process.env.APP_URL || "http://127.0.0.1:5184");
      await p.getByRole("button", { name: "Skip", exact: true }).click();
      await p.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await p.locator(".date-select").waitFor();
      for (const lang of ["en", "pt"]) {
        if (lang === "pt") {
          await p.locator(".settings-link").click();
          await p
            .getByRole("button", {
              name: lang.toLowerCase() === "pt" ? "Português" : "English",
              exact: true,
            })
            .click();
          await p.locator(".identity-actions [type=submit]").click();
        }
        for (const i of [0, 1]) {
          await p.locator(".view-switch button").nth(i).click();
          assert.equal(await p.locator(".date-chevron").count(), 0);
          assert.equal(await p.locator(".date-select svg").count(), 1);
          const date = p.locator(".date-select");
          const before = await date.getAttribute("aria-label");
          assert.equal(
            await p.locator(".calnav>button:visible").count(),
            width > 760 ? 4 : 2,
          );
          if (width > 760) {
            await p.locator(".week-step").first().click();
            assert.notEqual(await date.getAttribute("aria-label"), before);
            await p.locator(".week-step").last().click();
            assert.equal(await date.getAttribute("aria-label"), before);
          }
          await date.click();
          await p.locator(".prev-week").click();
          assert.notEqual(await date.getAttribute("aria-label"), before);
          await date.click();
          await p.locator(".next-week").click();
          assert.equal(await date.getAttribute("aria-label"), before);
          await date.click();
          await p
            .locator(
              i === 0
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
