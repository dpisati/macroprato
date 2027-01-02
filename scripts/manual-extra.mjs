import { cameraFixture } from "./barcode-video.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { demo } from "../src/plan.ts";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 1366]) {
    const pt = width !== 390;
    const p = await b.newPage({
      colorScheme: pt ? "dark" : "light",
      viewport: { width, height: 850 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(5500);
    p.on("pageerror", (e) => console.log(e.message));
    await p.addInitScript(
      (data) => {
        if (!localStorage.getItem("plateplan.v1"))
          localStorage.setItem("plateplan.v1", JSON.stringify(data));
      },
      { pt, calendar: {}, profile: demo, swaps: {}, favs: [], dark: !pt },
    );
    await p.addInitScript(cameraFixture);
    await p.goto(process.env.BASE_URL || "http://127.0.0.1:5184/");
    const click = (s) => p.locator(s).first().click();
    await click(".daily-card .add-extra");
    const pickerTheme = await p.locator(".dialog .filterbox").first().evaluate(el =>
      getComputedStyle(el).colorScheme
    );
    assert.equal(pickerTheme, pt ? "light" : "dark");
    if (process.env.CAPTURE)
      await p.screenshot({ path: "/tmp/extra" + width + ".png" });
    await click(".manual-entry button");
    await p.locator(".create-dialog").waitFor();
    await p.keyboard.press("Escape");
    await p.locator(".create-dialog").waitFor({ state: "hidden" });
    await click(".manual-entry button");
    const modal = p.locator(".create-dialog");
    await modal.locator(".batch-fields input").first().fill("Pasta");
    const servings = modal.locator(".batch-fields input").last();
    assert.equal(await servings.inputValue(), "1");
    await servings.fill("2");
    for (const code of ["9400547001811", "9300462103051"]) {
      await modal
        .getByRole("button", { name: /Scan or enter|Ler código/ })
        .click();

      await modal.locator(".label-comparison").waitFor();
      assert.equal(await modal.locator(".lookup-row input").inputValue(), code);
      await modal.locator("[data-ui=dialog-actions] button").last().click();
    }
    await modal
      .locator(".composer")
      .evaluate((el) => (el.scrollTop = el.scrollHeight));
    await modal.locator(".serving-view button").last().click();
    assert.match(await modal.locator("output").innerText(), /193 kcal/);
    await modal.locator(".serving-view button").first().click();
    assert.match(await modal.locator("output").innerText(), /97/);
    if (process.env.CAPTURE)
      await p.screenshot({ path: "/tmp/batch" + width + ".png" });
    await servings.fill("0");
    assert.ok(
      await modal
        .locator("[data-ui=dialog-actions] button")
        .last()
        .isDisabled(),
    );
    await servings.fill("2");
    const save = modal.locator("[data-ui=dialog-actions] button").last();
    await save.waitFor();
    assert.ok(
      await modal
        .locator(".composer")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await save.click();
    await modal.waitFor({ state: "hidden" });
    await p.locator(".daily-card .meal").filter({ hasText: "Pasta" }).waitFor();
    await p.reload();
    await p.locator(".daily-card .meal").filter({ hasText: "Pasta" }).waitFor();
    const saved = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("plateplan.v1")),
    );
    assert.equal(saved.custom.length, 1);
    const extras = Object.values(saved.calendar)
      .flatMap((d) => d.meals)
      .filter((m) => m.extra);
    assert.equal(extras.length, 1);
    assert.equal(extras[0].id, 10000);
    assert.equal(saved.custom[0].items.length, 2);
    assert.equal(saved.custom[0].servings, 2);
    assert.deepEqual(Object.values(extras[0].ingredients), [105, 36]);
    assert.equal(Math.round(extras[0].total[0]), 97);
    console.log(
      width,
      "cancel, barcode, save once, extra meal and reload passed",
    );
    await p.close();
  }
} finally {
  await b.close();
}
