import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1366, 320, 390]) {
    const p = await b.newPage({
      viewport: { width, height: 768 },
      isMobile: width < 600,
      hasTouch: width < 600,
    });
    await p.goto("http://127.0.0.1:5184");
    await p.getByText("Available offline", { exact: false }).waitFor();
    const measure = async (key) => {
      const box = await p.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ]);
      console.log(width, key, box);
      if (process.env.PREVIEW)
        await p.screenshot({
          path: process.env.PREVIEW + "/" + width + key + ".png",
        });
      assert.ok(box[0] <= width);
      if (width === 1366) assert.ok(box[1] <= 768);
    };
    await measure("base");
    await p.locator("header [data-slot=button]").click();
    await p.locator("select[name=risk]").selectOption("0");
    await p.locator("select[name=count]").selectOption("6");
    await p.locator("button[type=submit]").click();
    await measure("six");
    await p.getByText("Week", { exact: true }).click();
    await measure("week");
    await p.getByText("PT", { exact: true }).click();
    await measure("semana");
    await p.getByText("Dia", { exact: true }).click();
    await measure("dia");
    await p.close();
  }
} finally {
  await b.close();
}
