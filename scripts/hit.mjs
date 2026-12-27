import { chromium } from "playwright";
import assert from "node:assert/strict";
import { demo } from "../src/plan.ts";
import { emptyDay, editMeal, dateKey, offsetDate } from "../src/calendar.ts";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const pt of [false, true]) {
    const first = dateKey(new Date()),
      second = dateKey(offsetDate(new Date(), 1));
    const profile = { ...demo, count: 3 };
    const plan = [47, 48, 49].reduce(
      (v, id, i) => editMeal(v, i * 2, id),
      emptyDay(profile),
    );
    const p = await b.newPage({
      viewport: { width: pt ? 320 : 1366, height: 840 },
    });
    p.setDefaultTimeout(5000);
    await p.addInitScript(
      (data) => {
        if (!localStorage["plateplan.v1"])
          localStorage["plateplan.v1"] = JSON.stringify(data);
      },
      {
        profile,
        pt,
        calendar: { [first]: plan, [second]: plan },
        prepSelection: {
          first,
          custom: true,
          days: [0, 1],
          eaten: false,
          freeze: false,
        },
      },
    );
    await p.goto("http://127.0.0.1:5184/");
    const click = (s) => p.locator(s).first().click();
    await click(".adjustments button");
    const results = await p.locator(".balance table tr").allInnerTexts();
    console.log(results);
    assert.equal(results.length, 5);
    await click(".balance [data-ui=dialog-actions] button:last-child");
    await p.reload();
    await p.locator(".dish-title").first().waitFor();
    assert.equal(await p.locator(".meal").count(), 3);
    await click("nav button:last-child");
    await click(".subnav button:last-child");
    await p.locator(".prep-period [data-slot=accordion-trigger]").click();
    await p.locator(".full-week").waitFor();
    for (const name of ["prep", "cart"]) {
      if (name === "cart") await click(".subnav button:first-child");
      await p.emulateMedia({ media: "print" });
      await p.evaluate(() => document.fonts.ready);
      assert.ok((await p.locator(".paper").innerText()).includes("MealMate"));
      if (process.env.PREVIEW)
        await p.pdf({
          path: process.env.PREVIEW + "/" + name + pt + ".pdf",
          format: "A4",
          printBackground: true,
          displayHeaderFooter: false,
        });
      await p.emulateMedia({ media: "screen" });
    }
    await p.close();
  }
} finally {
  await b.close();
}
