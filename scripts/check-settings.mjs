import { chooseOption } from "./choose.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { demo } from "../src/plan.ts";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 768, 1512]) {
    const pt = width === 390 || width === 768;
    const p = await b.newPage({
      viewport: { width, height: 800 },
      reducedMotion: "reduce",
      hasTouch: width <= 760,
    });
    p.setDefaultTimeout(10000);
    await p.addInitScript(
      (d) => {
        if (window === top && !localStorage.getItem("plateplan.v1"))
          localStorage.setItem("plateplan.v1", JSON.stringify(d));
      },
      {
        profile: demo,
        pt,
        dark: width === 390 || width === 1512,
        calendar: {},
        swaps: {},
        favs: [],
      },
    );
    await p.goto(process.env.BASE_URL ?? "http://127.0.0.1:5184/");
    await p.waitForFunction(
      () => !!sessionStorage.getItem("plateplan.navigation"),
    );
    const positions = () =>
      p
        .locator(
          "main > .toolbar :is(.calnav > button,.view-switch,.view-switch button)",
        )
        .evaluateAll((nodes) =>
          nodes.map((n) => {
            const { x, y, width, height } = n.getBoundingClientRect();
            return [x, y, width, height];
          }),
        );
    if (width > 1024) {
      const offset = await p.evaluate(() => {
        const right = (s) =>
          document.querySelector(s).getBoundingClientRect().right;
        return right(".toolbar .today") - right(".columns .summary");
      });
      assert.ok(Math.abs(offset) < 1, "Today must align with the summary");
    }
    const initial = await positions();
    assert.equal(initial.length, 7);
    for (const index of [0, 1]) {
      await p.locator(".toolbar .view-switch button").nth(index).click();
      await p.waitForSelector(index === 0 ? ".matrix" : ".columns");
      assert.deepEqual(await positions(), initial);
    }
    await p.click(".settings-link");
    const checkLogo = async (pt) => {
      assert.equal(
        await p.innerText("header .logo"),
        width > 760 ? "MealMate" : pt ? "Plano do dia" : "Day plan",
      );
    };
    await checkLogo(pt);
    const suggested = p.locator(".daily-card .add .energy-label");
    assert.ok((await suggested.count()) > 0);
    assert.equal(
      (await suggested.first().innerText()).trim(),
      pt ? "Sugestão" : "Suggested",
    );

    const box = () => p.locator(".profile-dialog").boundingBox();
    await p.waitForSelector(".settings-profile");
    const before = await box();
    const columns = (selector) =>
      p.locator(selector).evaluateAll((xs) =>
        xs.map((e) => {
          const r = e.getBoundingClientRect();
          return [r.x, r.width, r.height];
        }),
      );
    const checkFooter = async () => {
      const [status, done] = await columns(".identity-actions > *");
      const gap = done[0] - status[0] - status[1];
      assert.ok(gap >= 23.9, String(gap));
      console.log("Footer gap", gap);
    };
    await checkFooter();
    const actions = await columns(".transfer-buttons button");
    assert.equal(actions.length, 2);
    assert.ok(Math.abs(actions[0][1] - actions[1][1]) < 1);
    assert.equal(await p.locator(".transfer-buttons button svg").count(), 2);
    assert.ok(await p.locator(".transfer-guide").isVisible());
    const more = p.locator(".transfer-more");
    if (await more.isVisible()) {
      assert.equal(await p.locator(".transfer-buttons").isVisible(), false);
      await more.click();
      await p.waitForSelector(".transfer-menu");
      assert.equal(
        await p.locator(".transfer-menu [role=menuitem]").count(),
        2,
      );
      await p.keyboard.press("Escape");
    } else if (width <= 760) {
      const label = await p.locator(".transfer-row h3").boundingBox();
      const row = await p.locator(".transfer-buttons").boundingBox();
      assert.ok(row.y - label.y - label.height >= 14);
    }
    const [profile] = await columns(".settings-profile");
    const [close] = await columns(".profile-dialog > .spread .ui-close");
    const gap = close[0] - profile[0] - profile[1];
    console.log("Header gap", gap);
    assert.ok(gap >= 12);
    const style = (selector) =>
      p.locator(selector).evaluate((e) => {
        const c = getComputedStyle(e);
        return [
          c.height,
          c.fontSize,
          c.fontWeight,
          c.padding,
          c.border,
          c.borderRadius,
          c.backgroundColor,
          c.backgroundImage,
          c.color,
        ];
      });
    assert.deepEqual(
      await columns(".language button"),
      await columns(".app-options .option-line:last-child button"),
    );
    const switches = await columns(".app-options [data-ui=segmented]");
    assert.equal(switches.length, 3);
    for (const rect of switches) assert.deepEqual(rect, switches[0]);
    async function activeColor(selector) {
      const button = p.locator(selector);
      await button.tap();
      assert.ok(
        await button.evaluate((el) => {
          const probe = document.createElement("span");
          probe.style.backgroundColor = "var(--control-active)";
          el.append(probe);
          const ok =
            getComputedStyle(el).backgroundColor ===
            getComputedStyle(probe).backgroundColor;
          probe.remove();
          return ok;
        }),
        selector,
      );
    }
    if (width <= 760) {
      for (const selector of [
        "#tab-2",
        "#tab-0",
        ".appearance button:first-child",
        ".appearance button:nth-child(2)",
        ".units button:first-child",
        ".language button[aria-pressed=true]",
      ])
        await activeColor(selector);
    }
    const choice = p.locator(".language button");
    await choice.nth(+!pt).press("Space");
    const stored = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("plateplan.v1")));
    assert.equal((await stored()).pt, !pt);
    await checkLogo(!pt);
    if (width <= 760) {
      assert.equal(
        await p.innerText(".settings-profile"),
        pt ? "Nutrition" : "Nutrição",
      );
      const [heading] = await columns(".profile-dialog > .spread h2");
      assert.ok(heading[0] + heading[1] + 7 <= profile[0]);
    }
    assert.equal(await p.innerText("#tab-0"), pt ? "General" : "Geral");
    await p.click(".appearance button:last-child");
    await p.click(".app-options .units button:last-child");
    assert.equal((await stored()).dark, "system");
    assert.equal((await stored()).imperial, true);
    await p.click(".profile-dialog > .spread .ui-close");
    await p.reload();
    await p.click(".settings-link");
    assert.equal(await choice.nth(+!pt).getAttribute("aria-pressed"), "true");
    await p.click("#tab-1");
    const reference = await style("[name=diet]");
    assert.equal(reference[0], width <= 900 ? "44px" : "40px");
    for (const field of ["daily", "pattern"]) {
      assert.deepEqual(await style("[name=" + field + "]"), reference);
    }
    for (const i of [1, 3, 2]) {
      await p.click("#tab-" + i);
      assert.deepEqual(await box(), before);
    }
    assert.deepEqual(await style("#health"), reference);
    const rows = p.locator("#panel-2 [data-slot=accordion-trigger]");
    assert.equal(await rows.count(), 4);
    await rows.first().click();
    assert.equal(await rows.first().getAttribute("aria-expanded"), "true");
    assert.deepEqual(await box(), before);
    assert.ok(
      await p
        .locator(".options-body")
        .evaluate((e) => e.scrollWidth <= e.clientWidth),
    );
    await p.click(".settings-profile");
    await p.waitForSelector(".nutrition-fields");
    await p.fill("#nutrition-age", "37");
    assert.equal((await stored()).profile.age, 37);
    await p.fill("#nutrition-age", "3");
    assert.equal((await stored()).profile.age, 37);
    assert.equal((await stored()).draft.raw.age, "3");
    await p.fill("#nutrition-age", "38");
    assert.equal((await stored()).draft, undefined);
    await p.reload();
    await p.click(".myprofile");
    await checkFooter();
    await p.fill('[autocomplete="given-name"]', "Demo");
    await p.click(".portrait");
    await p.locator(".photo-options button[aria-pressed]").nth(2).click();
    await p.reload();
    await p.click(".myprofile");
    assert.equal(await p.inputValue('[autocomplete="given-name"]'), "Demo");
    assert.equal((await stored()).person.avatar, 2);
    assert.equal((await stored()).profile.age, 38);
    await p.keyboard.press("Escape");
    await p.click(".settings-link");
    await p.click("#tab-1");
    await p.locator("[name=snacks]").fill("2");
    await chooseOption(p.locator("[name=diet]"), "2");
    await chooseOption(p.locator("[name=pattern]"), "1");
    await p.click("#tab-2");
    await chooseOption(p.locator("#health"), "1");
    await p.reload();
    await p.click(".settings-link");
    const { profile: savedProfile } = await stored();
    assert.equal(savedProfile.diet, 2);
    assert.equal(savedProfile.pattern, 1);
    assert.equal(savedProfile.risk, 1);
    assert.equal(savedProfile.weekly, 35);
    await p.keyboard.press("Escape");
    await p.click(".settings-link");
    await p.click("#tab-2");
    await chooseOption(p.locator("#health"), "0");
    await p.keyboard.press("Escape");
    await p.click("button.fill:visible");
    await p.click('[data-fill="variety"]');
    if (width <= 760) {
      const heights = await p
        .locator(".daily-card article")
        .evaluateAll((items) => items.map((item) => item.offsetHeight));
      assert.ok(
        heights.length && heights.every((h) => h >= (width <= 360 ? 120 : 112)),
      );
    }
    await p.locator(".daily-card button.meal strong").first().click();
    await p.waitForSelector(".recipe-scroll");
    assert.equal(await p.locator(".meal .energy-label").count(), 0);
    const [frame] = await columns(".dialog:has(.recipe-scroll)");
    const [thumb] = await columns(".dialog h2 .plate-photo");
    const [exit] = await columns(
      ".dialog:has(.recipe-scroll) > .spread > .ui-close",
    );
    const pad = await p
      .locator(".recipe-scroll")
      .evaluate((e) => parseFloat(getComputedStyle(e).paddingLeft));
    assert.ok(Math.abs(thumb[0] - frame[0] - pad) < 1);
    assert.ok(Math.abs(frame[0] + frame[1] - exit[0] - exit[1] - pad) < 1);
    console.log(width, pt ? "PT" : "EN", "OK");
    await p.close();
  }
} finally {
  await b.close();
}
