import { cameraFixture } from "./barcode-video.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 1366]) {
    const p = await b.newPage({
      viewport: { width, height: 860 },
      serviceWorkers: "allow",
    });
    const pt = width !== 390;
    p.setDefaultTimeout(6500);
    await p.addInitScript((pt) => {
      if (!localStorage.getItem("plateplan.v1"))
        localStorage.setItem(
          "plateplan.v1",
          JSON.stringify({
            pt,
            profile: null,
            calendar: {},
            favs: [],
            swaps: {},
            dark: !pt,
          }),
        );
    }, pt);
    await p.addInitScript(cameraFixture);
    const lookups = [];
    p.on("request", (r) => {
      if (r.url().endsWith("/api/product")) lookups.push(r.url());
    });
    p.on("pageerror", (e) => console.log(e.message));
    await p.goto(process.env.BASE_URL || "http://127.0.0.1:5184/");
    const click = (name) =>
      p
        .getByRole("button", { name, exact: typeof name === "string" })
        .first()
        .click();
    const start = async () => {
      await click(pt ? "Receitas" : "Recipes");
      await click(/Create meal|Criar refeição/);
      await click(/Scan or enter label|Ler código/);
    };
    await p.waitForFunction(
      () => !!navigator.serviceWorker.controller,
      undefined,
      { timeout: 60000 },
    );
    if (width === 390) {
      await p.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await p.waitForFunction(
        async () => {
          for (const key of await caches.keys()) {
            const cache = await caches.open(key);
            for (const req of await cache.keys()) {
              if (!req.url.endsWith(".js")) continue;
              const js = await (await cache.match(req)).text();
              if (
                js.includes("BrowserMultiFormatOneDReader") &&
                js.includes("decodeFromCanvas")
              )
                return true;
            }
          }
          return false;
        },
        undefined,
        { timeout: 18000 },
      );
      await p.reload();
      await p.context().setOffline(true);
    }
    await start();
    const modal = p.locator(".create-dialog");
    const lookup = async (code) => {
      await modal.locator(".lookup-row input").fill(code);
      await click(pt ? "Buscar" : "Look up");
    };
    await click(pt ? "Escanear" : "Scan");
    const table = modal.locator(".label-comparison");
    try {
      await table.waitFor();
    } catch (e) {
      console.log(await modal.innerText());
      throw e;
    }
    assert.equal(
      await modal.locator(".lookup-row input").inputValue(),
      "9400547001811",
    );
    assert.match(await table.innerText(), /142[.,]8 kcal/);
    assert.equal(
      await modal
        .locator(".composer")
        .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
      true,
    );
    if (process.env.CAPTURE)
      await p.screenshot({ path: "/tmp/scan" + width + ".png" });
    await modal.locator(".product-numbers input").first().fill("70");
    await click(pt ? "Adicionar" : "Add product");
    await click(pt ? "Salvar" : "Save meal");
    await modal.waitFor({ state: "hidden" });
    await p.reload();
    await start();
    await p.context().setOffline(true);
    await lookup("09400547001811");
    await table.waitFor();
    assert.match(await table.innerText(), /147 kcal/);
    await lookup("9300462103051");
    await table.waitFor();
    assert.match(await table.innerText(), /50[.,]4 kcal/);
    await lookup("7891000001516");
    await table.waitFor();
    assert.match(await table.innerText(), /103[.,]8 kcal/);
    assert.equal(lookups.length, 0);
    console.log(
      width,
      "camera, serving, corrections, reload and offline NZ/AU/BR passed",
    );
    await p.close();
  }
} finally {
  await b.close();
}
