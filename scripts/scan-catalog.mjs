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
      // A real EAN-13 waveform for 9400547001811, supplied to the camera decoder as video.
      navigator.mediaDevices.getUserMedia = async () => {
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 320;
        const ctx = canvas.getContext("2d");
        const bars =
          "10101000110100111010011101100010011101011101101010111001011100101100110100100011001101100110101";
        const draw = () => {
          ctx.fillStyle = "white";
          ctx.fillRect(0, 0, 640, 320);
          ctx.fillStyle = "black";
          [...bars].forEach((v, i) => {
            if (v === "1") ctx.fillRect(82 + i * 5, 42, 5, 230);
          });
        };
        draw();
        const stream = canvas.captureStream(10);
        const timer = setInterval(
          () => (stream.active ? draw() : clearInterval(timer)),
          80,
        );
        return stream;
      };
    }, pt);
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
    if (width === 390) {
      await p.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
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
