import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 375, 390, 430]) {
    const p = await b.newPage({
      viewport: { width, height: 800 },
      isMobile: true,
      hasTouch: true,
    });
    await p.goto(process.env.APP_URL || "http://127.0.0.1:5184");
    await p.getByRole("button", { name: "Skip", exact: true }).click();
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await p.locator(".date-select").waitFor();
    await p.locator(".view-switch button").first().tap();
    for (const lang of ["en", "pt"]) {
      if (lang === "pt") {
        await p.locator(".settings-link").tap();
        await p.getByRole("button", {name:"Português",exact:true}).click();
        await p.locator(".identity-actions [type=submit]").tap();
      }
      const rows = await p.locator(".matrix tr").evaluateAll((trs) =>
        trs.map((t) =>
          Array.from(t.children)
            .slice(1)
            .map((el) => {
              const r = (
                el.querySelector("button") || el
              ).getBoundingClientRect();
              return [r.x, r.right, r.width];
            }),
        ),
      );
      const left = rows[0][0][0],
        right = width - rows[0][6][1];
      console.log(width, lang, "left/right/column", left, right, rows[0][0][2]);
      assert.ok(Math.abs(left - right) < 0.1);
      for (const cells of rows) {
        assert.equal(cells.length, 7);
        for (const [i, r] of cells.entries()) {
          assert.ok(Math.abs(r[0] - rows[0][i][0]) < 0.1);
          assert.ok(Math.abs(r[2] - rows[0][0][2]) < 0.1);
        }
      }
    }
    await p.close();
  }
} finally {
  await b.close();
}
