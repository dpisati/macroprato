import { chromium } from "playwright";
import sharp from "sharp";
import assert from "node:assert/strict";
import { demo } from "../src/plan.ts";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36",
  });
  await p.addInitScript(
    (data) => (localStorage["plateplan.v1"] = JSON.stringify(data)),
    { pt: false, profile: demo, calendar: {} },
  );
  const client = await p.context().newCDPSession(p);
  await client.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { bottom: 32 },
  });
  await p.goto(process.env.APP_URL || "http://127.0.0.1:5184/");
  await p.waitForSelector(".add");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null);
  // CDP does not switch Chrome to an installed WebAPK. Enable its standalone CSS for this test only.
  await p.evaluate(() => {
    let count = 0;
    for (let sheet of document.styleSheets)
      for (let rule of sheet.cssRules)
        if (rule.media?.mediaText.includes("display-mode: standalone")) {
          rule.media.mediaText = "screen";
          count++;
        }
    if (count < 2) throw Error("standalone styles missing");
  });
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    for (let value of ["light", "dark"]) {
      await client.send("Emulation.setEmulatedMedia", {
        features: [
          { name: "display-mode", value: "standalone" },
          { name: "prefers-color-scheme", value },
        ],
      });
      await p.evaluate(
        (v) => (document.documentElement.dataset.theme = v),
        value,
      );
      for (let y of [0, 2000]) {
        await p.evaluate((y) => scrollTo(0, y), y);
        await p.waitForTimeout(350);
        let { data, info } = await sharp(await p.screenshot())
          .removeAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });
        console.log(
          value,
          y,
          info.width,
          Math.min(...data.subarray(-info.width * 3 * 32)),
          await p.evaluate(() => [
            "standalone CSS simulation",
            getComputedStyle(document.querySelector("header nav"))
              .paddingBottom,
          ]),
        );
        assert.ok(data.subarray(-info.width * 3 * 32).every((c) => c === 255));
      }
    }
  }
  const manifest = () =>
    p.evaluate(async () => {
      let m = await (await fetch("/manifest.webmanifest")).json();
      return [
        m.background_color,
        m.theme_color,
        ...(await Promise.all(
          m.icons.map(async (i) => [
            i.src,
            (await (await fetch(i.src)).blob()).size,
          ]),
        )),
      ];
    });
  const first = await manifest();
  console.log(first);
  assert.deepEqual(first.slice(0, 2), ["#09634f", "#ffffff"]);
  assert.equal(
    await p.locator("meta[name=theme-color]").getAttribute("content"),
    "#ffffff",
  );
  for (const [url] of first.slice(2)) {
    const res = await p.request.get(new URL(url, p.url()).href);
    const { data, info } = await sharp(await res.body())
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    let whites = [0, 0];
    for (let i = 0; i < data.length; i += 4) {
      assert.equal(data[i + 3], 255);
      assert.ok(data[i + 1] > 65);
      if (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255)
        whites[(i / 4) % info.width < info.width / 2 ? 0 : 1]++;
    }
    assert.ok(whites.every((n) => n > info.width ** 2 * 0.01));
    console.log(url, "opaque, white fork/spoon pixels", whites);
  }
  await p.context().setOffline(true);
  assert.deepEqual(await manifest(), first);
  console.log("offline OK");
} finally {
  await b.close();
}
