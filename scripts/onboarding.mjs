import { chooseOption } from "./choose.mjs";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { demo } from "../src/plan.ts";
const advance = (p, step) => p.click('.welcome-plan[data-step="' + step + '"] button[type=submit]');
const url = process.env.TEST_URL || "http://127.0.0.1:5184/";
await Promise.all(
  [chromium, webkit].map(async (engine) => {
    const b = await engine.launch(
      engine === chromium ? { channel: "chrome" } : {},
    );
    try {
      for (const [i, width] of [390, 1366, 320, 1366, 390, 1366].entries()) {
        const pt = i % 2 === (engine === webkit ? 1 : 0),
          imperial = i % 2 === 1;
        const p = await b.newPage({
          viewport: { width, height: 844 },
          locale: pt ? "pt-BR" : "en-US",
        });
        if (pt) await p.addInitScript(() => localStorage.setItem("mealmate.language", "pt"));
        p.setDefaultTimeout(6500);
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        const field = (k) => "#nutrition-" + k;
        const save = async () => {
          await p.click(".profile-actions button[type=submit]");
          await p.waitForSelector(".profile-dialog", { state: "hidden" });
        };
        const clickFill = async () => {
          {
            await p.click("button.fill:visible");
            await p.click('[data-fill="variety"]');
          }
          await p.waitForSelector(".daily-card button.meal");
        };
        const check = async () => {
          for (const [i, name] of [
            ".balance",
            ".balance",
            ".adjust-date",
          ].entries()) {
            await p.locator(".adjustments button").nth(i).click();
            await p.waitForSelector(name);
            assert.equal(await p.locator(".nutrition-fields").count(), 0);
            await p.keyboard.press("Escape");
            await p.waitForSelector("[role=dialog]", { state: "hidden" });
          }
        };
        await p.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
        await advance(p, 0);
        await p.waitForSelector(field("weight"));
        if (imperial) await p.locator(".units button").nth(1).click();
        await p.fill(
          field("weight"),
          imperial ? "165.347" : pt ? "65,0" : "65.0",
        );
        if (!i) {
          await p.reload({ waitUntil: "domcontentloaded" });
          await p.waitForSelector(field("weight"));
          assert.ok(await p.inputValue(field("weight")));
        }
        await p.fill(field("height"), imperial ? "68.898" : "165");
        await p.fill(field("age"), "34");
        await chooseOption(p.locator(field("sex")), imperial ? "1" : "0");
        await advance(p, 1);
        await chooseOption(p.locator(field("activity")), imperial ? "1.55" : "1.4");
        const setFood = async (name, value) => {
          await p.click(".settings-link");
          await p.click("#tab-1");
          await chooseOption(p.locator("#food-" + name), value);
          await p.keyboard.press("Escape");
          await p.waitForSelector("[role=dialog]", { state: "hidden" });
        };
        assert.equal(
          await p.locator("#nutrition-diet").count(),
          1,
        );
        await chooseOption(p.locator("#nutrition-diet"), String(i));
        await advance(p, 2);
        await p.locator(".welcome-food .chips button").filter({
          hasText: pt ? /^Frutas$/ : /^Fruit$/,
        }).click();
        assert.equal(await p.locator(".welcome-food [data-slot=accordion]").count(), 0);
        await advance(p, 3);
        await p.click(".welcome-plan .profile-actions button:first-child");
        assert.equal(await p.locator(".welcome-title").count(), 1);
        await advance(p, 3);
        assert.deepEqual(await p.locator(".welcome-title").allTextContents(), [
          pt ? "O que fica de fora?" : "What should we leave out?",
        ]);
        assert.equal(await p.locator(".welcome-food [data-slot=accordion]").count(), 0);
        await p.locator(".welcome-food .chips button").first().click();
        await save();
        await p.waitForSelector(".daily-card .fill[data-guide]");
        assert.equal(await p.locator(".daily-card button.meal").count(), 0);
        const first = await p.evaluate(() => JSON.parse(localStorage.getItem("plateplan.v1")));
        assert.equal(first.profile.diet, i);
        assert.deepEqual(first.preferences.likes, [29]);
        assert.deepEqual(first.preferences.avoid, ["cilantro"]);
        assert.equal(first.onboarding, false);
        await p.waitForSelector(".fill-guide");
        await clickFill();
        await check();
        await p.reload({ waitUntil: "domcontentloaded" });
        await p.waitForSelector(".daily-card button.meal");
        await check();
        await p.click(".burn");
        assert.deepEqual(
          await p.locator(".macro-chart dt button").allTextContents(),
          pt
            ? ["Proteína", "Gordura", "Carboidratos"]
            : ["Protein", "Fat", "Carbs"],
        );
        if (!i) {
          await p.fill("#nutrition-height", "1.65");
          await p.click(".profile-actions button[type=submit]");
          assert.equal(
            await p.evaluate(() => document.activeElement.name),
            "height",
          );
          await p.fill("#nutrition-height", "165");
          await p.locator(".macro-chart dt button").first().click();
          await p.fill("#split-percent", "");
          assert.ok(await p.isDisabled(".split-actions button:last-child"));
          await p.fill("#split-percent", "15");
          await p.click(".split-actions .cancel");
          await save();
          await setFood("pattern", "2");
          await p.click(".burn");
          await p.fill("#nutrition-carbGrams", "9999");
          await p.click(".profile-actions button[type=submit]");
          assert.equal(
            await p.evaluate(() => document.activeElement.name),
            "carbGrams",
          );
          await p.fill("#nutrition-carbGrams", "12");
          await p.waitForSelector(".macro-chart");
        }
        await save();
        await setFood("pattern", "1");
        assert.equal(await p.locator(".manual-notice").count(), 0);
        assert.deepEqual(errors, []);
        console.log(engine.name(), width, pt ? "PT" : "EN", "diet", i, "ok");
        await p.close();
      }
      for (const mode of [
        "protein",
        "risk",
        "BMI",
        "storage",
        "quota",
        "legacy",
      ]) {
        const p = await b.newPage({
          viewport: { width: 390, height: 844 },
          locale: "en-US",
        });
        p.setDefaultTimeout(6500);
        await p.addInitScript(
          ({ mode, demo }) => {
            if (mode === "storage" || mode === "quota") {
              Storage.prototype[mode === "storage" ? "getItem" : "setItem"] =
                () => {
                  throw new Error("Unavailable");
                };
              return;
            }
            if (localStorage.getItem("plateplan.v1")) return;
            let profile = { ...demo, activity: 1.4 };
            if (mode === "protein")
              Object.assign(profile, { activity: 1.5, protein: 1.8 });
            if (mode === "risk") profile.risk = 1;
            if (mode === "BMI") profile.weight = 120;
            if (mode === "legacy") {
              profile.goal = 0;
              profile.protein = 1.2;
              delete profile.pace;
            }
            localStorage.setItem(
              "plateplan.v1",
              JSON.stringify({ profile, calendar: {} }),
            );
          },
          { mode, demo },
        );
        await p.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
        if (mode === "protein") {
          await p.waitForSelector("button.fill");
          await p.click(".burn");
          await p.waitForSelector(".protein-help");
          assert.equal(await p.locator("#nutrition-protein").getAttribute("value"), "1.8");
          await p.click(".profile-actions button[type=submit]");
          await p.waitForSelector(".profile-dialog", { state: "hidden" });
          await p.reload({ waitUntil: "domcontentloaded" });
          {
            await p.click("button.fill");
            await p.click('[data-fill="variety"]');
          }
          await p.waitForSelector(".daily-card button.meal");
          await p.locator(".adjustments button").first().click();
          await p.waitForSelector(".balance");
          assert.equal(
            await p.evaluate(
              () =>
                JSON.parse(localStorage.getItem("plateplan.v1")).profile
                  .protein,
            ),
            1.8,
          );
        } else if (mode === "legacy") {
          await p.waitForSelector("button.fill");
        } else if (["storage", "quota"].includes(mode)) {
          await advance(p, 0);
          for (let [k, v] of Object.entries({
            weight: "65",
            height: "165",
            age: "34",
          }))
            await p.fill("#nutrition-" + k, v);
          for (const step of [1,2,3]) await advance(p, step);
          await p.click(".profile-actions button[type=submit]");
          {
            await p.click("button.fill");
            await p.click('[data-fill="variety"]');
          }
          await p.waitForSelector(".daily-card button.meal");
          await p.waitForSelector("main [role=alert]");
        } else {
          await p.waitForSelector(".manual-notice");
          assert.equal(await p.locator("button.fill").count(), 0);
          await p.locator(".daily-card button.add").first().click();
          await p.waitForSelector(".dialog .library");
          await p.keyboard.press("Escape");
        }
        console.log(engine.name(), mode, "ok");
        await p.close();
      }
    } finally {
      await b.close();
    }
  }),
);
