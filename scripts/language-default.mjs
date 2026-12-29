import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.APP_URL || "http://127.0.0.1:5184";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1366]) {
    const page = await browser.newPage({
      baseURL, locale: "pt-BR", viewport: { width, height: 844 },
      colorScheme: width === 390 ? "dark" : "light",
    });
    page.setDefaultTimeout(12000);
    const observe = () => {
      window.firstLanguages = [];
      const sample = () => {
        const root = document.documentElement;
        if (root?.lang) window.firstLanguages.push(root.lang);
        if (document.readyState !== "complete") requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    };
    await page.addInitScript(observe);
    async function english(page) {
      await page.waitForLoadState("load");
      await page.waitForTimeout(150);
      const languages = await page.evaluate(() => [
        ...window.firstLanguages, document.documentElement.lang,
      ]);
      assert(languages.every(lang => lang.startsWith("en")), languages.join(","));
    }
    const button = (name) => page.getByRole("button", { name, exact: true });
    await page.goto("/");
    await button("Skip").waitFor();
    await english(page);
    assert.match(await page.title(), /Meal planner/);
    assert.match(await page.locator('meta[name="description"]').getAttribute("content"), /Plan your meals/);
    assert.equal((await (await page.request.get("/manifest.webmanifest")).json()).lang, "en-US");
    await page.reload();
    await button("Skip").waitFor();
    await english(page);
    await button("Skip").click();
    await page.locator(".settings-link").click();
    await button("Português").click();
    await page.waitForFunction(() => document.documentElement.lang === "pt-BR");
    await page.reload();
    await button("Configurações").waitFor();
    await page.goto("/about");
    await page.locator('.language [hreflang="pt-BR"][aria-current]').waitFor();
    await page.locator('.language [hreflang="en"]').click();
    await page.reload();
    await english(page);
    await page.close();

    const intro = await browser.newPage({
      baseURL, locale: "pt-BR", viewport: { width, height: 844 },
    });
    await intro.addInitScript(observe);
    await intro.goto("/about#phone");
    await english(intro);
    assert.equal(await intro.locator("html").getAttribute("lang"), "en");
    assert.match(await intro.locator("#phone h2").innerText(), /Install on your phone/);
    await intro.locator('.language [hreflang="pt-BR"]').click();
    await intro.goto("/about");
    assert.equal(await intro.locator("html").getAttribute("lang"), "pt-BR");
    await intro.goto("/");
    await intro.waitForFunction(() => document.documentElement.lang === "pt-BR");
    await intro.close();

    const blocked = await browser.newPage({ baseURL, locale: "pt-BR" });
    await blocked.addInitScript(observe);
    await blocked.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() { throw new DOMException("Blocked", "SecurityError"); },
      });
    });
    await blocked.goto("/about");
    await english(blocked);
    await blocked.goto("/");
    await blocked.getByRole("button", { name: "Skip", exact: true }).waitFor();
    await english(blocked);
    await blocked.close();
    console.log(width, "English first visit, reload and saved Portuguese verified");
  }
} finally {
  await browser.close();
}
